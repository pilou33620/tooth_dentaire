//! Comptes avec mot de passe : la porte du lien public (futur cabinet).
//!
//! Dès qu'un compte existe, plus personne n'entre sans se connecter, poste serveur compris :
//! derrière un relais (Tailscale Funnel, tunnel), toutes les requêtes arrivent de 127.0.0.1 et
//! rien ne distingue Internet du poste lui-même. Sans compte, rien ne change.
//!
//! Les comptes vivent dans donnees/config.json (« comptes ») : jamais dans la base, que
//! /api/etat envoie aux postes. Mot de passe du gérant perdu : retirer « comptes » de ce
//! fichier et relancer l'outil.

use std::collections::HashMap;
use std::num::NonZeroU32;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use base64::Engine;
use ring::pbkdf2;
use serde_json::{json, Map, Value};
use web_tools_commun::appairage::biscuit_recu;
use web_tools_commun::serveur::Requete;

use crate::base::{texte, Erreur, Res};
use crate::serveur::{charger_config, enregistrer_config};

pub const BISCUIT: &str = "tooth_session";
pub const MOT_DE_PASSE_MIN: usize = 10;
/// PBKDF2-HMAC-SHA256 ; le nombre de tours est noté dans chaque compte : il pourra monter.
const TOURS: u32 = if cfg!(test) { 1_000 } else { 600_000 };
/// Une session s'éteint après une nuit sans activité.
const INACTIVITE: Duration = Duration::from_secs(12 * 3600);
/// Au 5e échec d'affilée sur un compte : pause de 30 s, doublée à chaque nouvel échec, 5 min au plus.
const ESSAIS: u32 = 5;
const PAUSE: u64 = 30;
const PAUSE_MAX: u64 = 300;

#[derive(Clone, Debug, PartialEq)]
pub struct Session {
    pub nom: String,
    /// Gérant : gère les comptes et les réglages réservés au poste serveur.
    pub admin: bool,
}

pub struct Comptes {
    config: PathBuf,
    comptes: Mutex<Map<String, Value>>,                   // nom -> {sel, hache, tours, admin}
    sessions: Mutex<HashMap<String, (Session, Instant)>>, // jeton -> (qui, dernière activité)
    echecs: Mutex<HashMap<String, (u32, Instant)>>,       // nom en minuscules -> (échecs, bloqué jusqu'à)
}

fn b64(octets: &[u8]) -> String {
    base64::engine::general_purpose::STANDARD.encode(octets)
}

fn alea<const N: usize>() -> [u8; N] {
    let mut t = [0u8; N];
    getrandom::getrandom(&mut t).expect("pas de source d'aléa");
    t
}

fn tours(n: u32) -> NonZeroU32 {
    NonZeroU32::new(n).unwrap_or(NonZeroU32::MIN)
}

/// Le mot de passe est-il celui du compte ? (comparaison à durée constante, par ring)
fn verifier(compte: &Value, mot: &str) -> bool {
    let lire = |k: &str| base64::engine::general_purpose::STANDARD.decode(texte(&compte[k])).unwrap_or_default();
    let n = tours(compte["tours"].as_u64().unwrap_or(0) as u32);
    pbkdf2::verify(pbkdf2::PBKDF2_HMAC_SHA256, n, &lire("sel"), mot.as_bytes(), &lire("hache")).is_ok()
}

/// Le cookie de session. Secure dès que le navigateur est venu en HTTPS (relais compris).
pub fn biscuit(jeton: &str, https: bool) -> String {
    let duree = if jeton.is_empty() { 0 } else { 31_536_000 }; // vide : déconnexion
    format!("{BISCUIT}={jeton}; Path=/; Max-Age={duree}; HttpOnly; SameSite=Strict{}", if https { "; Secure" } else { "" })
}

impl Comptes {
    pub fn ouvrir(config: &Path) -> Self {
        let comptes = charger_config(config).get("comptes").and_then(Value::as_object).cloned().unwrap_or_default();
        Comptes { config: config.to_path_buf(), comptes: Mutex::new(comptes), sessions: Mutex::default(), echecs: Mutex::default() }
    }

    /// Y a-t-il des comptes ? Alors la connexion est obligatoire pour tout le monde.
    pub fn actifs(&self) -> bool {
        !self.comptes.lock().unwrap().is_empty()
    }

    /// [{nom, admin}], sans rien du mot de passe.
    pub fn liste(&self) -> Value {
        self.comptes.lock().unwrap().iter().map(|(nom, c)| json!({"nom": nom, "admin": c["admin"] == true})).collect()
    }

    fn remplacer(&self, comptes: Map<String, Value>, nom: &str) -> Res<()> {
        let mut c = charger_config(&self.config);
        c.insert("comptes".into(), Value::Object(comptes.clone()));
        enregistrer_config(&self.config, &c)?;
        *self.comptes.lock().unwrap() = comptes;
        // mot de passe changé ou compte retiré : ses sessions ouvertes s'arrêtent
        self.sessions.lock().unwrap().retain(|_, (s, _)| s.nom != nom);
        Ok(())
    }

    /// Crée un compte, ou change le mot de passe et le rôle d'un compte existant.
    pub fn enregistrer(&self, nom: &str, mot: &str, admin: bool) -> Res<()> {
        let nom = nom.trim();
        if nom.is_empty() || nom.chars().count() > 40 || nom.chars().any(char::is_control) {
            return Err(Erreur::Donnees("Nom du compte : 1 à 40 caractères.".into()));
        }
        if mot.chars().count() < MOT_DE_PASSE_MIN || mot.len() > 200 {
            return Err(Erreur::Donnees(format!("Mot de passe : {MOT_DE_PASSE_MIN} caractères au moins (200 au plus).")));
        }
        let mut c = self.comptes.lock().unwrap().clone();
        // même nom à la casse près : c'est le même compte
        let nom = c.keys().find(|k| k.to_lowercase() == nom.to_lowercase()).cloned().unwrap_or_else(|| nom.to_string());
        // toujours un gérant : sans lui, plus personne ne pourrait gérer les comptes
        let admin = admin || !c.iter().any(|(k, v)| *k != nom && v["admin"] == true);
        let sel: [u8; 16] = alea();
        let mut hache = [0u8; 32];
        pbkdf2::derive(pbkdf2::PBKDF2_HMAC_SHA256, tours(TOURS), &sel, mot.as_bytes(), &mut hache);
        c.insert(nom.clone(), json!({"sel": b64(&sel), "hache": b64(&hache), "tours": TOURS, "admin": admin}));
        self.remplacer(c, &nom)
    }

    pub fn retirer(&self, nom: &str) -> Res<()> {
        let mut c = self.comptes.lock().unwrap().clone();
        if c.remove(nom).is_none() {
            return Err(Erreur::Donnees("Compte inconnu.".into()));
        }
        // vaut aussi pour le dernier compte : sans compte, un lien public resterait ouvert à tous
        if !c.values().any(|v| v["admin"] == true) {
            return Err(Erreur::Donnees("Il faut garder un compte gérant.".into()));
        }
        self.remplacer(c, nom)
    }

    /// Ok(jeton de session) ou Err(message à afficher).
    // shortcut: les essais sont comptés par compte, pas par adresse (derrière un relais, tout
    // arrive de 127.0.0.1) : un inconnu qui connaît un nom peut retarder ce compte de 5 min.
    // Compter par adresse quand le relais est choisi (son en-tête X-Forwarded-For).
    pub fn connecter(&self, nom: &str, mot: &str) -> Result<String, String> {
        let cle = nom.trim().to_lowercase();
        let compte = self.comptes.lock().unwrap().iter().find(|(k, _)| k.to_lowercase() == cle).map(|(k, v)| (k.clone(), v.clone()));
        // les noms inconnus partagent un seul compteur : la table ne grossit pas avec les essais
        let seau = if compte.is_some() { cle } else { String::new() };
        let maintenant = Instant::now();
        {
            // l'essai est compté avant d'être vérifié : des essais lancés ensemble ne passent pas la limite
            let mut echecs = self.echecs.lock().unwrap();
            let (n, fin) = echecs.entry(seau.clone()).or_insert((0, maintenant));
            if let Some(reste) = fin.checked_duration_since(maintenant).filter(|d| !d.is_zero()) {
                return Err(format!("Trop d'essais : réessayez dans {} s.", reste.as_secs() + 1));
            }
            *n += 1;
            if *n >= ESSAIS {
                *fin = maintenant + Duration::from_secs((PAUSE << (*n - ESSAIS).min(8)).min(PAUSE_MAX));
            }
        }
        let trouve = match &compte {
            Some((_, c)) if verifier(c, mot) => compte,
            Some(_) => None,
            None => {
                // même calcul qu'un vrai essai : le délai ne dit pas si le nom existe
                verifier(&json!({"sel": "", "hache": b64(&[0; 32]), "tours": TOURS}), mot);
                None
            }
        };
        let Some((nom, c)) = trouve else { return Err("Nom ou mot de passe incorrect.".into()) };
        self.echecs.lock().unwrap().remove(&seau);
        let jeton: String = alea::<32>().iter().map(|o| format!("{o:02x}")).collect();
        self.sessions.lock().unwrap().insert(jeton.clone(), (Session { nom, admin: c["admin"] == true }, maintenant));
        Ok(jeton)
    }

    /// La session de cette requête. activite=false : la surveillance de fond ne la prolonge pas.
    pub fn session(&self, r: &Requete, activite: bool) -> Option<Session> {
        let jeton = biscuit_recu(r, BISCUIT)?;
        let maintenant = Instant::now();
        let mut s = self.sessions.lock().unwrap();
        s.retain(|_, (_, vu)| maintenant.duration_since(*vu) < INACTIVITE);
        let (qui, vu) = s.get_mut(&jeton)?;
        if activite {
            *vu = maintenant;
        }
        Some(qui.clone())
    }

    pub fn deconnecter(&self, r: &Requete) {
        if let Some(jeton) = biscuit_recu(r, BISCUIT) {
            self.sessions.lock().unwrap().remove(&jeton);
        }
    }
}
