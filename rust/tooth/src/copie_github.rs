//! Copie de la base sur le dépôt GitHub privé du cabinet (pilou33620/tooth_db).
//!
//! Chaque jour à 13 h 30 et à l'arrêt de l'outil, le serveur fait une sauvegarde cohérente
//! (sauvegarde.rs) et l'envoie comme `stock.db` à la racine du dépôt : l'historique des
//! commits garde les versions précédentes. Pas besoin de git sur le poste : l'envoi passe par
//! l'API GitHub.
//!
//! La clé (jeton « Contents : lecture et écriture » limité à tooth_db) est saisie dans les
//! Réglages du poste serveur ; elle reste dans donnees/config.json. Distincte de la clé des
//! signalements : une clé qui peut écrire dans tooth_dentaire pourrait pousser du code que
//! tous les postes installeraient.
//!
//! Restaurer : télécharger stock.db depuis GitHub (ou une version plus ancienne dans
//! l'historique du fichier), puis comme une sauvegarde locale.

use std::sync::Mutex;
use std::time::Duration;

use base64::Engine;
use chrono::{NaiveDate, NaiveDateTime, NaiveTime};
use serde_json::{json, Value};

use crate::base::{texte, Base, Erreur, Res};
use crate::{journal, sauvegarde};

pub const DEPOT: &str = "pilou33620/tooth_db";
pub const FICHIER: &str = "stock.db";
pub const CLE_CONFIG: &str = "github_token_base";
pub const DELAI: u64 = 120; // s : une base de plusieurs Mo sur une connexion lente

/// Envoie (contenu, clé). Remplacé dans les essais.
pub type Envoyer<'a> = &'a dyn Fn(&[u8], &str) -> Result<(), String>;

// Un envoi à la fois : 13 h 30 et l'arrêt peuvent se croiser, et GitHub refuse un second
// envoi fait sur la même version du fichier.
static VERROU: Mutex<()> = Mutex::new(());
// Version du fichier sur GitHub (exigée pour le remplacer) : évite une lecture à chaque envoi,
// l'envoi à la fermeture de la fenêtre n'ayant que quelques secondes.
static SHA: Mutex<String> = Mutex::new(String::new());
static DERNIER: Mutex<Value> = Mutex::new(Value::Null);

pub fn heure() -> NaiveTime {
    NaiveTime::from_hms_opt(13, 30, 0).unwrap()
}

/// Vrai si l'envoi du jour est dû : 13 h 30 passée et pas encore fait aujourd'hui.
pub fn envoi_du(n: NaiveDateTime, dernier: Option<NaiveDate>) -> bool {
    n.time() >= heure() && dernier != Some(n.date())
}

/// Le dernier envoi de ce démarrage : {date, ok, message}, ou null.
pub fn dernier() -> Value {
    DERNIER.lock().unwrap_or_else(|e| e.into_inner()).clone()
}

/// Sauvegarde la base et l'envoie sur GitHub.
pub fn copier(base: &Base, jeton: &str, envoyer: Envoyer) -> Res<()> {
    let _g = VERROU.lock().unwrap_or_else(|e| e.into_inner());
    let quand = sauvegarde::maintenant();
    let r = sauvegarde::sauvegarder(base, None, sauvegarde::GARDER, quand)
        .and_then(|c| std::fs::read(&c.chemin).map_err(|e| Erreur::Interne(e.to_string())))
        .and_then(|octets| envoyer(&octets, jeton).map_err(Erreur::Indisponible));
    let message = r.as_ref().err().map(|e| e.to_string());
    *DERNIER.lock().unwrap_or_else(|e| e.into_inner()) =
        json!({"date": quand.format("%Y-%m-%dT%H:%M:%S").to_string(), "ok": r.is_ok(), "message": message});
    match &message {
        None => journal::dire(&format!("[*] Base copiée sur GitHub ({DEPOT})")),
        Some(m) => journal::dire(&format!("[!] Copie de la base sur GitHub impossible : {m}")),
    }
    r
}

fn raison(e: ureq::Error) -> String {
    match e {
        ureq::Error::Status(401, _) => "clé GitHub refusée (expirée ?).".into(),
        ureq::Error::Status(403 | 404, _) => format!("la clé n'a pas accès au dépôt {DEPOT} (droit « Contents » en écriture ?)."),
        ureq::Error::Status(code, _) => format!("GitHub a répondu {code}."),
        e => format!("pas d'internet ? ({e})"),
    }
}

/// Remplace stock.db sur le dépôt (le crée la première fois).
pub fn envoyer_github(octets: &[u8], jeton: &str) -> Result<(), String> {
    let agent = ureq::AgentBuilder::new().timeout(Duration::from_secs(DELAI)).build();
    let url = format!("https://api.github.com/repos/{DEPOT}/contents/{FICHIER}");
    let entetes = |r: ureq::Request| {
        r.set("Authorization", &format!("Bearer {jeton}"))
            .set("User-Agent", "tooth_dentaire")
            .set("X-GitHub-Api-Version", "2022-11-28")
    };
    let lire = |r: ureq::Response| -> Result<Value, String> {
        serde_json::from_str(&r.into_string().map_err(|e| e.to_string())?).map_err(|e| e.to_string())
    };
    let mut sha = SHA.lock().unwrap_or_else(|e| e.into_inner()).clone();
    if sha.is_empty() {
        // « object » : rend la version même au-delà de 1 Mo (sans le contenu)
        match entetes(agent.get(&url)).set("Accept", "application/vnd.github.object+json").call() {
            Ok(r) => sha = texte(&lire(r)?["sha"]),
            Err(ureq::Error::Status(404, _)) => {} // pas encore de stock.db (ou pas d'accès : le PUT le dira)
            Err(e) => return Err(raison(e)),
        }
    }
    let mut corps = json!({
        "message": format!("Sauvegarde du {}", sauvegarde::maintenant().format("%d/%m/%Y %H:%M")),
        "content": base64::engine::general_purpose::STANDARD.encode(octets),
    });
    if !sha.is_empty() {
        corps["sha"] = json!(sha);
    }
    let rep = entetes(agent.put(&url))
        .set("Accept", "application/vnd.github+json")
        .set("Content-Type", "application/json")
        .send_string(&corps.to_string());
    let mut garde = SHA.lock().unwrap_or_else(|e| e.into_inner());
    match rep {
        Ok(r) => {
            *garde = texte(&lire(r)?["content"]["sha"]);
            Ok(())
        }
        Err(e) => {
            garde.clear(); // version peut-être changée sur GitHub : relue au prochain envoi
            Err(raison(e))
        }
    }
}

#[cfg(test)]
mod essais {
    use super::*;
    use crate::base::aides::{base_temp, produit};
    use std::cell::RefCell;

    fn t(j: u32, h: u32, mi: u32) -> NaiveDateTime {
        NaiveDate::from_ymd_opt(2026, 12, j).unwrap().and_hms_opt(h, mi, 0).unwrap()
    }

    #[test]
    fn une_fois_par_jour_a_13h30() {
        assert!(!envoi_du(t(9, 13, 29), None));
        assert!(envoi_du(t(9, 13, 30), None));
        assert!(!envoi_du(t(9, 18, 0), Some(t(9, 0, 0).date())));
        assert!(envoi_du(t(10, 13, 31), Some(t(9, 0, 0).date())));
    }

    #[test]
    fn copie_envoyee_et_etat_retenu() {
        let (b, _) = base_temp();
        b.update_produit(&produit("REF1", json!({}))).unwrap();
        let recu = RefCell::new((Vec::new(), String::new()));
        copier(&b, "cle", &|o: &[u8], j: &str| {
            *recu.borrow_mut() = (o.to_vec(), j.to_string());
            Ok(())
        })
        .unwrap();
        let (octets, jeton) = recu.into_inner();
        assert!(octets.starts_with(b"SQLite format 3\0") && jeton == "cle");
        assert_eq!(dernier()["ok"], true);
        // échec : l'erreur est rendue et affichée dans les Réglages
        let e = copier(&b, "cle", &|_: &[u8], _: &str| Err("pas d'internet".into()));
        assert!(matches!(e, Err(Erreur::Indisponible(_))));
        assert_eq!((dernier()["ok"].clone(), dernier()["message"].clone()), (json!(false), json!("pas d'internet")));
    }
}
