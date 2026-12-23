//! Signalements de bug et idées d'amélioration envoyés depuis les Réglages.
//!
//! Chaque signalement part dans un salon Discord par un webhook : un message court, et le texte
//! complet avec les journaux (navigateur et serveur) en fichier joint. L'adresse du webhook
//! (`discord_webhook`) s'écrit à la main dans donnees/config.json du poste serveur : c'est un
//! secret (qui l'a peut écrire dans le salon), jamais dans le code ni renvoyé aux postes.
//!
//! Sans internet ou sans webhook, le signalement est gardé dans donnees/signalements_en_attente.json
//! et renvoyé plus tard : à l'envoi suivant et toutes les 30 minutes.

use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::Duration;

use serde_json::{json, Value};

use crate::base::{texte, vrai, Erreur, Res};

pub const DELAI: u64 = 15; // s
pub const INTERVALLE_RENVOI: u64 = 30 * 60; // s
pub const LONGUEUR_MAX: usize = 5000;
pub const JOURNAUX_MAX: usize = 20000; // caractères par journal
pub const MESSAGE_MAX: usize = 1900; // Discord refuse au-delà de 2000 caractères

static VERROU: Mutex<()> = Mutex::new(());

/// Envoie le signalement (signalement, adresse du webhook). Remplacé dans les essais.
pub type Poster<'a> = &'a dyn Fn(&Value, &str) -> Result<(), String>;

fn fichier_attente(dossier: &Path) -> PathBuf {
    dossier.join("signalements_en_attente.json")
}

fn lire_attente(dossier: &Path) -> Vec<Value> {
    std::fs::read_to_string(fichier_attente(dossier))
        .ok()
        .and_then(|t| serde_json::from_str::<Value>(&t).ok())
        .and_then(|v| v.as_array().cloned())
        .unwrap_or_default()
}

fn ecrire_attente(dossier: &Path, liste: &[Value]) -> Res<()> {
    let io = |e: std::io::Error| Erreur::Interne(e.to_string());
    std::fs::create_dir_all(dossier).map_err(io)?;
    let chemin = fichier_attente(dossier);
    let tmp = chemin.with_extension("json.tmp");
    let t = serde_json::to_string_pretty(liste).map_err(|e| Erreur::Interne(e.to_string()))?;
    std::fs::write(&tmp, t).map_err(io)?;
    std::fs::rename(&tmp, &chemin).map_err(io)
}

/// Texte d'un champ du formulaire (`str(x or "")` de Python).
fn champ(data: &Value, cle: &str) -> String {
    if vrai(&data[cle]) {
        texte(&data[cle])
    } else {
        String::new()
    }
}

fn debut(t: &str, n: usize) -> String {
    t.chars().take(n).collect()
}

fn bloc_journal(titre: &str, t: &str) -> String {
    let t = t.trim();
    let n = t.chars().count();
    let t: String = t.chars().skip(n.saturating_sub(JOURNAUX_MAX)).collect();
    if t.is_empty() {
        String::new()
    } else {
        format!("\n\n===== {titre} =====\n{t}")
    }
}

/// Valide le formulaire et construit le signalement {message, fichier} : le message pour le salon,
/// le fichier joint avec la description entière et les journaux.
pub fn preparer(data: &Value, version: &str, quand: Option<chrono::DateTime<chrono::Local>>, journal_serveur: &str) -> Res<Value> {
    let entete = match data["type"].as_str() {
        Some("bug") => "🐞 **Bug**",
        Some("idee") => "💡 **Idée**",
        _ => return Err(Erreur::Donnees("Choisir « Bug » ou « Idée ».".into())),
    };
    let description = champ(data, "description").trim().to_string();
    if description.chars().count() < 5 {
        return Err(Erreur::Donnees("Décrire le problème ou l'idée en quelques mots.".into()));
    }
    let description = debut(&description, LONGUEUR_MAX);
    let auteur = debut(champ(data, "auteur").trim(), 40);
    let quand = quand.unwrap_or_else(chrono::Local::now).format("%d/%m/%Y %H:%M");
    let par = if auteur.is_empty() { String::new() } else { format!(" de {auteur}") };
    let version = if version.is_empty() { "inconnue" } else { version };
    let entete = format!("{entete}{par} — {quand} — version {version}");
    let mut message = format!("{entete}\n{description}");
    if message.chars().count() > MESSAGE_MAX {
        message = format!("{}…\n_(suite dans le fichier joint)_", debut(&message, MESSAGE_MAX - 40));
    }
    let mut fichier = format!("{entete}\n\n{description}");
    fichier += &bloc_journal("Journal du navigateur", &champ(data, "journaux"));
    fichier += &bloc_journal("Journal du serveur", journal_serveur);
    Ok(json!({"message": message, "fichier": fichier}))
}

/// Adresse de webhook Discord valable (évite d'envoyer les journaux ailleurs sur une faute de frappe).
pub fn webhook_valide(url: &str) -> bool {
    ["https://discord.com/api/webhooks/", "https://discordapp.com/api/webhooks/"]
        .iter()
        .any(|p| url.starts_with(p) && url.len() > p.len())
        && !url.chars().any(char::is_whitespace)
}

/// Publie le signalement dans le salon : message + fichier signalement.txt (envoi multipart).
pub fn poster_discord(s: &Value, url: &str) -> Result<(), String> {
    if !webhook_valide(url) {
        return Err("adresse du webhook Discord invalide".into());
    }
    // Ancien format (ticket GitHub gardé avant la version 2.3.0) : titre en message, corps en fichier
    let (message, fichier) = match s.get("message") {
        Some(m) => (texte(m), texte(&s["fichier"])),
        None => (debut(&texte(&s["title"]), MESSAGE_MAX), texte(&s["body"])),
    };
    let limite = "----tooth-signalement-7c1e9a";
    let charge = json!({"content": message, "allowed_mentions": {"parse": []},
                        "attachments": [{"id": 0, "filename": "signalement.txt"}]});
    let corps = format!(
        "--{limite}\r\nContent-Disposition: form-data; name=\"payload_json\"\r\nContent-Type: application/json\r\n\r\n{charge}\r\n\
         --{limite}\r\nContent-Disposition: form-data; name=\"files[0]\"; filename=\"signalement.txt\"\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n{fichier}\r\n\
         --{limite}--\r\n"
    );
    let rep = ureq::AgentBuilder::new()
        .timeout(Duration::from_secs(DELAI))
        .build()
        .post(url)
        .set("Content-Type", &format!("multipart/form-data; boundary={limite}"))
        .set("User-Agent", "tooth_dentaire")
        .send_string(&corps);
    match rep {
        Ok(_) => Ok(()),
        Err(ureq::Error::Status(code, _)) => Err(format!("Discord a répondu {code}")),
        // l'adresse du webhook est un secret : jamais dans le journal
        Err(e) => Err(e.to_string().replace(url, "webhook")),
    }
}

/// Renvoie les signalements gardés ; rend le nombre de ceux qui restent.
pub fn envoyer_en_attente(dossier: &Path, webhook: &str, poster: Poster) -> Res<usize> {
    let _g = VERROU.lock().unwrap_or_else(|e| e.into_inner());
    let mut restants = lire_attente(dossier);
    if restants.is_empty() || webhook.is_empty() {
        return Ok(restants.len());
    }
    while !restants.is_empty() {
        if poster(&restants[0], webhook).is_err() {
            break;
        }
        restants.remove(0);
        ecrire_attente(dossier, &restants)?;
    }
    Ok(restants.len())
}

/// Envoie un signalement. {"envoye": true} ; sinon (pas d'internet, pas de webhook)
/// {"envoye": false, "en_attente": n} : rien n'est perdu, il repartira plus tard.
pub fn signaler(data: &Value, dossier: &Path, webhook: &str, version: &str, journal_serveur: &str, poster: Poster) -> Res<Value> {
    let signalement = preparer(data, version, None, journal_serveur)?;
    envoyer_en_attente(dossier, webhook, poster)?;
    if !webhook.is_empty() && poster(&signalement, webhook).is_ok() {
        return Ok(json!({"envoye": true}));
    }
    let _g = VERROU.lock().unwrap_or_else(|e| e.into_inner());
    let mut attente = lire_attente(dossier);
    attente.push(signalement);
    ecrire_attente(dossier, &attente)?;
    Ok(json!({"envoye": false, "en_attente": attente.len(), "webhook_configure": !webhook.is_empty()}))
}

#[cfg(test)]
mod essais {
    use super::*;
    use std::cell::RefCell;

    fn bug() -> Value {
        json!({"type": "bug", "description": "Le placard ne s'ouvre plus\nquand on scanne", "auteur": "Léa"})
    }

    const URL: &str = "https://discord.com/api/webhooks/1/abc";

    #[test]
    fn signalement_prepare() {
        let s = preparer(&bug(), "3.0.0 (abc1234)", None, "").unwrap();
        let m = s["message"].as_str().unwrap();
        assert!(m.starts_with("🐞 **Bug** de Léa — ") && m.contains("3.0.0 (abc1234)") && m.contains("Le placard ne s'ouvre plus"));
        assert!(s["fichier"].as_str().unwrap().contains("quand on scanne"));
        let idee = preparer(&json!({"type": "idee", "description": "Un mode sombre"}), "", None, "").unwrap();
        assert!(idee["message"].as_str().unwrap().starts_with("💡 **Idée** — "));
    }

    #[test]
    fn formulaire_incomplet_refuse() {
        for d in [json!(null), json!({"type": "x", "description": "assez long"}), json!({"type": "bug", "description": "  "})] {
            assert!(matches!(preparer(&d, "", None, ""), Err(Erreur::Donnees(_))), "{d}");
        }
    }

    #[test]
    fn webhook_controle() {
        assert!(webhook_valide(URL) && webhook_valide("https://discordapp.com/api/webhooks/1/abc"));
        for faux in ["", "https://discord.com/api/webhooks/", "http://discord.com/api/webhooks/1/a", "https://exemple.fr/api/webhooks/1/a", "https://discord.com/api/webhooks/1/a b"] {
            assert!(!webhook_valide(faux), "{faux}");
        }
        assert!(poster_discord(&json!({"message": "m", "fichier": "f"}), "https://exemple.fr/x").is_err());
    }

    #[test]
    fn envois() {
        let d = crate::dossier_essai("signalements");
        let envoyes = RefCell::new(Vec::new());
        let discord = |s: &Value, u: &str| -> Result<(), String> {
            envoyes.borrow_mut().push((s.clone(), u.to_string()));
            Ok(())
        };
        let en_panne = |_: &Value, _: &str| Err::<(), String>("pas d'internet".into());
        // envoi direct
        assert_eq!(signaler(&bug(), &d, URL, "", "", &discord).unwrap(), json!({"envoye": true}));
        assert_eq!(envoyes.borrow()[0].1, URL);
        // sans internet : gardé, puis renvoyé avec le suivant, dans l'ordre
        let r = signaler(&bug(), &d, URL, "", "", &en_panne).unwrap();
        assert_eq!((r["envoye"].clone(), r["en_attente"].clone()), (json!(false), json!(1)));
        envoyes.borrow_mut().clear();
        assert_eq!(signaler(&json!({"type": "idee", "description": "Une idée"}), &d, URL, "", "", &discord).unwrap()["envoye"], true);
        let genres: Vec<bool> = envoyes.borrow().iter().map(|(s, _)| s["message"].as_str().unwrap().starts_with("🐞")).collect();
        assert_eq!(genres, [true, false]);
        assert_eq!(envoyer_en_attente(&d, URL, &en_panne).unwrap(), 0);
    }

    #[test]
    fn sans_webhook_garde_en_attente() {
        let d = crate::dossier_essai("signalements");
        let jamais = |_: &Value, _: &str| -> Result<(), String> { panic!("pas d'envoi sans webhook") };
        let r = signaler(&bug(), &d, "", "", "", &jamais).unwrap();
        assert_eq!(r, json!({"envoye": false, "en_attente": 1, "webhook_configure": false}));
        // le jour où le webhook est écrit dans config.json, il part
        assert_eq!(envoyer_en_attente(&d, URL, &|_: &Value, _: &str| Ok(())).unwrap(), 0);
    }

    #[test]
    fn journaux_joints_et_bornes() {
        let mut d = bug();
        d["journaux"] = json!(format!("[erreur] boum\n{}", "x".repeat(30000)));
        d["description"] = json!("y".repeat(4000));
        let s = preparer(&d, "", None, "GET /api/etat 500").unwrap();
        let f = s["fichier"].as_str().unwrap();
        assert!(f.contains("===== Journal du navigateur =====") && f.contains(&"x".repeat(100)));
        assert!(f.contains("===== Journal du serveur =====") && f.contains("GET /api/etat 500"));
        assert!(f.contains(&"y".repeat(4000)) && f.chars().count() < 2 * JOURNAUX_MAX + LONGUEUR_MAX + 500);
        // message borné pour Discord, la suite est dans le fichier
        let m = s["message"].as_str().unwrap();
        assert!(m.chars().count() <= 2000 && m.contains("suite dans le fichier joint"));
        // Sans journaux, pas de bloc vide
        assert!(!preparer(&bug(), "", None, "").unwrap()["fichier"].as_str().unwrap().contains("====="));
    }
}
