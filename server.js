// ============================================================
// PLASMA FORKS — NoSQL Backend Server
// Express.js + MongoDB — all 7 collections fully managed
// ============================================================

const express  = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const path     = require('path');

const app      = express();
const PORT     = 3000;
const MONGO_URI = 'mongodb://localhost:27017';
const DB_NAME  = 'gameDB';

app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── MongoDB connection ─────────────────────────────────────
let db;

MongoClient.connect(MONGO_URI)
  .then(client => {
    db = client.db(DB_NAME);
    console.log('✓ Connecté à MongoDB — gameDB');
    return seedDatabase();
  })
  .then(() => {
    console.log('✓ Base de données initialisée (7 collections)');
  })
  .catch(err => {
    console.error('✗ Erreur MongoDB:', err.message);
    process.exit(1);
  });

// ════════════════════════════════════════════════════════════
// SEED — Initialise toutes les 7 collections si elles sont vides
// ════════════════════════════════════════════════════════════
async function seedDatabase() {
  // Ensure all collections exist
  const existing = (await db.listCollections().toArray()).map(c => c.name);
  const needed = ['joueurs','inventaires','catalogueObjets','transactionsAchats','cartesJeu','parties','evenementsTelemetrie'];
  for (const col of needed) {
    if (!existing.includes(col)) await db.createCollection(col);
  }

  // ── Index ─────────────────────────────────────────────────
  await Promise.all([
    db.collection('joueurs').createIndex({ pseudo: 1 }, { unique: true, background: true }),
    db.collection('inventaires').createIndex({ joueur_id: 1 }, { background: true }),
    db.collection('evenementsTelemetrie').createIndex({ horodatage: -1 }, { background: true }),
    db.collection('evenementsTelemetrie').createIndex({ type_evenement: 1 }, { background: true }),
    db.collection('evenementsTelemetrie').createIndex({ pseudo_joueur: 1 }, { background: true }),
    db.collection('parties').createIndex({ statut: 1 }, { background: true }),
    db.collection('transactionsAchats').createIndex({ joueur_id: 1 }, { background: true }),
    db.collection('catalogueObjets').createIndex({ id_objet: 1 }, { unique: true, background: true }),
    db.collection('cartesJeu').createIndex({ nom: 1 }, { background: true }),
  ]);

  // ── catalogueObjets ───────────────────────────────────────
  if (await db.collection('catalogueObjets').countDocuments() === 0) {
    await db.collection('catalogueObjets').insertMany([
      {
        id_objet: 'fork-standard',
        nom: 'Fork Standard',
        type_objet: 'Arme',
        rarete: 'Commun',
        prix: 0,
        disponible: true,
        attributs_specifiques: { degats: 20, vitesse: 10, precision: 70, ammo_type: 'plain' },
        description: 'Arme de base fournie à chaque soldat. Fiable mais peu puissante.',
        date_ajout: new Date('2024-01-01')
      },
      {
        id_objet: 'heated-forks',
        nom: 'Heated Forks',
        type_objet: 'Arme',
        rarete: 'Rare',
        prix: 900,
        disponible: true,
        attributs_specifiques: { degats: 45, vitesse: 15, precision: 80, ammo_type: 'heated' },
        description: 'Munitions incandescentes qui brûlent les armures ennemies. Arme intermédiaire.',
        date_ajout: new Date('2024-01-15')
      },
      {
        id_objet: 'plasma-forks',
        nom: 'Plasma Forks',
        type_objet: 'Arme',
        rarete: 'Légendaire',
        prix: 1200,
        disponible: true,
        attributs_specifiques: { degats: 80, vitesse: 25, precision: 95, ammo_type: 'plasma' },
        description: 'Arme plasma légendaire — la plus redoutable de l\'arsenal. Réservée aux élites.',
        date_ajout: new Date('2024-02-01')
      },
      {
        id_objet: 'ammo-box',
        nom: 'Boîte de munitions',
        type_objet: 'Consommable',
        rarete: 'Commun',
        prix: 150,
        disponible: true,
        attributs_specifiques: { clips: 2, type: 'clips' },
        description: 'Recharge de munitions standard. +2 chargeurs.',
        date_ajout: new Date('2024-01-01')
      },
      {
        id_objet: 'health-box',
        nom: 'Kit de soin',
        type_objet: 'Consommable',
        rarete: 'Commun',
        prix: 200,
        disponible: true,
        attributs_specifiques: { hp: 25, type: 'hp' },
        description: 'Pack médical de terrain. Restaure 25 points de vie.',
        date_ajout: new Date('2024-01-01')
      }
    ]);
    console.log('  ✓ catalogueObjets seedé (5 items)');
  }

  // ── cartesJeu ─────────────────────────────────────────────
  if (await db.collection('cartesJeu').countDocuments() === 0) {
    await db.collection('cartesJeu').insertMany([
      {
        nom: 'La Cafétéria',
        fichier: '01-intro',
        environnement: 'Crous — Salle à manger',
        description: 'La cafétéria du Crous. Tables métalliques renversées, odeur de sauce bolognaise rance. Un robot de nettoyage a disjoncté et un Kafar rôde entre les plateaux.',
        joueurs_max: 4,
        taille: 'Petite',
        difficulte: 'Facile',
        monstres: [
          { type: 'robot', count: 1, hp: 50,  vitesse: 4.0, description: 'Robot de nettoyage défaillant' },
          { type: 'kafar', count: 1, hp: 150, vitesse: 7.5, description: 'Kafar — ennemi élite, rapide et résistant' }
        ],
        nb_monstres_total: 2,
        nb_secrets: 0,
        duree_moyenne_minutes: 5,
        materiaux: { sol: 'metal-01', mur: 'metal-worn-01', plafond: 'metal-corrugated-02' },
        date_ajout: new Date('2024-01-01')
      },
      {
        nom: 'Le Couloir des Résidences',
        fichier: '02-corridor',
        environnement: 'Crous — Couloir B2',
        description: 'Le couloir interminable de la résidence B2. Murs en parpaing, lumières clignotantes, boîtes aux lettres fracassées. Le gardien et un Kafar patrouillent.',
        joueurs_max: 4,
        taille: 'Moyenne',
        difficulte: 'Normal',
        monstres: [
          { type: 'robot', count: 1, hp: 50,  vitesse: 4.0, description: 'Robot de surveillance' },
          { type: 'kafar', count: 1, hp: 150, vitesse: 7.5, description: 'Kafar gardien du couloir' }
        ],
        nb_monstres_total: 2,
        nb_secrets: 1,
        duree_moyenne_minutes: 10,
        materiaux: { sol: 'metal-02', mur: 'metal-worn-02', plafond: 'metal-corrugated-01' },
        date_ajout: new Date('2024-01-01')
      },
      {
        nom: 'Le Dépôt des Poubelles',
        fichier: '03-fuel-depot',
        environnement: 'Crous — Sous-sol technique',
        description: 'Le sous-sol où ils stockent les poubelles et les vieilles machines. Ça sent le carburant et le désespoir. Plusieurs robots contaminés et un Kafar de garde.',
        joueurs_max: 6,
        taille: 'Grande',
        difficulte: 'Difficile',
        monstres: [
          { type: 'robot', count: 10, hp: 50,  vitesse: 4.0, description: 'Robots de maintenance infectés' },
          { type: 'kafar', count: 1,  hp: 150, vitesse: 7.5, description: 'Kafar sous-sol' }
        ],
        nb_monstres_total: 11,
        nb_secrets: 2,
        duree_moyenne_minutes: 18,
        materiaux: { sol: 'metal-bumps-01', mur: 'metal-colored-04', plafond: 'metal-03' },
        date_ajout: new Date('2024-01-01')
      },
      {
        nom: 'La Salle des Machines',
        fichier: '04-engine-room',
        environnement: 'Crous — Local technique -2',
        description: 'Le cœur battant du Crous. Chaudières, câbles, tableaux électriques. L\'IA de gestion du chauffage a pris le contrôle de 13 robots et de 2 Kafars d\'élite.',
        joueurs_max: 8,
        taille: 'Très grande',
        difficulte: 'Expert',
        monstres: [
          { type: 'robot', count: 13, hp: 50,  vitesse: 4.0, description: 'Robots de production' },
          { type: 'kafar', count: 2,  hp: 150, vitesse: 7.5, description: 'Kafars commandants' }
        ],
        nb_monstres_total: 15,
        nb_secrets: 3,
        duree_moyenne_minutes: 25,
        materiaux: { sol: 'metal-bumps-02', mur: 'metal-colored-07', plafond: 'metal-colored-08' },
        date_ajout: new Date('2024-01-01')
      },
      {
        nom: "L'Arène NoSQL",
        fichier: '05-nosql-arena',
        environnement: 'Crous — Zone de démonstration',
        description: 'Arène spéciale construite pour la démo NoSQL. 6 Robots et 2 Kafars. Chaque kill, tir et mouvement est persisté dans MongoDB en temps réel.',
        joueurs_max: 10,
        taille: 'Grande',
        difficulte: 'Normal',
        monstres: [
          { type: 'robot', count: 6, hp: 50,  vitesse: 4.0, description: 'Robots de démonstration' },
          { type: 'kafar', count: 2, hp: 150, vitesse: 7.5, description: 'Kafars arène' }
        ],
        nb_monstres_total: 8,
        nb_secrets: 1,
        duree_moyenne_minutes: 15,
        mode_demo: true,
        tags: ['nosql', 'demo', 'mongodb', 'presentation', 'crous'],
        materiaux: { sol: 'metal-colored-02', mur: 'metal-colored-06', plafond: 'metal-corrugated-02' },
        date_ajout: new Date('2024-04-08')
      }
    ]);
    console.log('  ✓ cartesJeu seedé (5 cartes Crous)');
  }

  // ── joueurs (2 exemples historiques) ──────────────────────
  for (const j of [
    { pseudo: 'PlayerOne', email: 'playerone@gmail.com', niveau: 15, rang: 'Gold',
      genre: 'male', date_creation: new Date('2024-03-01'), parties_jouees: 0 },
    { pseudo: 'DarkKnight', email: 'darkknight@gmail.com', niveau: 22, rang: 'Platinum',
      genre: 'male', date_creation: new Date('2024-02-20'), parties_jouees: 0 }
  ]) {
    await db.collection('joueurs').updateOne(
      { pseudo: j.pseudo },
      { $setOnInsert: j },
      { upsert: true }
    );
  }

  // ── inventaires (2 exemples liés aux joueurs historiques) ─
  if (await db.collection('inventaires').countDocuments() === 0) {
    const p1 = await db.collection('joueurs').findOne({ pseudo: 'PlayerOne' });
    const p2 = await db.collection('joueurs').findOne({ pseudo: 'DarkKnight' });
    if (p1 && p2) {
      await db.collection('inventaires').insertMany([
        {
          joueur_id: p1._id,
          pseudo: 'PlayerOne',
          monnaie_virtuelle: 2500,
          objets_possedes: ['fork-standard', 'heated-forks'],
          equipements_sauvegardes: ['Heated Forks', 'Kit de soin'],
          charge_maximale: 50,
          slots_utilises: 2,
          derniere_modification: new Date('2024-03-15')
        },
        {
          joueur_id: p2._id,
          pseudo: 'DarkKnight',
          monnaie_virtuelle: 3400,
          objets_possedes: ['fork-standard', 'plasma-forks'],
          equipements_sauvegardes: ['Plasma Forks', 'Boîte de munitions'],
          charge_maximale: 50,
          slots_utilises: 2,
          derniere_modification: new Date('2024-03-18')
        }
      ]);
      console.log('  ✓ inventaires seedé');
    }
  }

  // ── transactionsAchats (2 exemples historiques) ───────────
  if (await db.collection('transactionsAchats').countDocuments() === 0) {
    const p1 = await db.collection('joueurs').findOne({ pseudo: 'PlayerOne' });
    const p2 = await db.collection('joueurs').findOne({ pseudo: 'DarkKnight' });
    const carte = await db.collection('cartesJeu').findOne({ fichier: '01-intro' });
    if (p1 && p2) {
      await db.collection('transactionsAchats').insertMany([
        {
          joueur_id: p1._id,
          pseudo: 'PlayerOne',
          date_achat: new Date('2024-03-15'),
          montant_total: 900,
          objets_achetes: ['heated-forks'],
          noms_objets: ['Heated Forks'],
          moyen_paiement: 'Carte bancaire',
          statut: 'completee',
          devise: 'Crédits virtuels'
        },
        {
          joueur_id: p2._id,
          pseudo: 'DarkKnight',
          date_achat: new Date('2024-03-18'),
          montant_total: 1200,
          objets_achetes: ['plasma-forks'],
          noms_objets: ['Plasma Forks'],
          moyen_paiement: 'PayPal',
          statut: 'completee',
          devise: 'Crédits virtuels'
        }
      ]);
      console.log('  ✓ transactionsAchats seedé');
    }
  }

  // ── parties (2 exemples historiques) ──────────────────────
  if (await db.collection('parties').countDocuments() === 0) {
    const p1 = await db.collection('joueurs').findOne({ pseudo: 'PlayerOne' });
    const p2 = await db.collection('joueurs').findOne({ pseudo: 'DarkKnight' });
    const carte1 = await db.collection('cartesJeu').findOne({ fichier: '01-intro' });
    const carte2 = await db.collection('cartesJeu').findOne({ fichier: '02-corridor' });
    await db.collection('parties').insertMany([
      {
        joueur_id: p1 ? p1._id : null,
        pseudo_joueur: 'PlayerOne',
        carte_id: carte1 ? carte1._id : null,
        niveau_carte: '01-intro',
        mode: 'Solo',
        heure_debut: new Date('2024-03-20T18:00:00'),
        heure_fin: new Date('2024-03-20T18:45:00'),
        statut: 'terminee',
        raison_fin: 'level_complete',
        score: 850,
        kills: 1,
        items_ramasses: 2,
        tirs: 34,
        version_jeu: 'crous-survival-1.0'
      },
      {
        joueur_id: p2 ? p2._id : null,
        pseudo_joueur: 'DarkKnight',
        carte_id: carte2 ? carte2._id : null,
        niveau_carte: '02-corridor',
        mode: 'Solo',
        heure_debut: new Date('2024-03-22T20:00:00'),
        heure_fin: new Date('2024-03-22T20:30:00'),
        statut: 'terminee',
        raison_fin: 'mort',
        score: 1200,
        kills: 3,
        items_ramasses: 4,
        tirs: 67,
        version_jeu: 'crous-survival-1.0'
      }
    ]);
    console.log('  ✓ parties seedé');
  }

  // ── evenementsTelemetrie (exemples historiques) ───────────
  if (await db.collection('evenementsTelemetrie').countDocuments() === 0) {
    const partie1 = await db.collection('parties').findOne({ pseudo_joueur: 'PlayerOne' });
    const partie2 = await db.collection('parties').findOne({ pseudo_joueur: 'DarkKnight' });
    await db.collection('evenementsTelemetrie').insertMany([
      {
        partie_id: partie1 ? partie1._id : null,
        pseudo_joueur: 'PlayerOne',
        genre: 'male',
        type_evenement: 'elimination',
        horodatage: new Date('2024-03-20T18:30:00'),
        donnees_evenement: {
          personnage: 'PlayerOne',
          cible: 'Robot',
          degats: 80,
          description: 'PlayerOne a éliminé Robot',
          kills_total: 1
        }
      },
      {
        partie_id: partie2 ? partie2._id : null,
        pseudo_joueur: 'DarkKnight',
        genre: 'male',
        type_evenement: 'victoire',
        horodatage: new Date('2024-03-22T20:25:00'),
        donnees_evenement: {
          personnage: 'DarkKnight',
          score: 1200,
          description: 'DarkKnight termine le niveau avec 1200 points'
        }
      }
    ]);
    console.log('  ✓ evenementsTelemetrie seedé');
  }
}

// ════════════════════════════════════════════════════════════
// API ROUTES
// ════════════════════════════════════════════════════════════

function requireDb(req, res) {
  if (!db) { res.status(503).json({ error: 'MongoDB non connecté' }); return false; }
  return true;
}

// ── POST /api/session/start ───────────────────────────────
app.post('/api/session/start', async (req, res) => {
  if (!requireDb(req, res)) return;
  try {
    const { pseudo, genre, niveau_carte, arme_depart, ammo_type } = req.body;

    // Upsert joueur
    const joueurResult = await db.collection('joueurs').findOneAndUpdate(
      { pseudo },
      {
        $set: {
          genre,
          derniere_connexion: new Date(),
          rang: req.body.rang || 'Bronze'
        },
        $setOnInsert: {
          email: `${pseudo.toLowerCase().replace(/\s/g,'')}@crous-survival.game`,
          niveau: 1,
          date_creation: new Date()
        },
        $inc: { parties_jouees: 1 }
      },
      { upsert: true, returnDocument: 'after' }
    );

    const joueur = joueurResult.value || joueurResult;

    // Upsert inventaire
    await db.collection('inventaires').updateOne(
      { joueur_id: joueur._id },
      {
        $setOnInsert: {
          joueur_id: joueur._id,
          pseudo,
          monnaie_virtuelle: 3000,
          objets_possedes: ['fork-standard'],
          equipements_sauvegardes: ['Fork Standard'],
          charge_maximale: 50,
          slots_utilises: 1
        }
      },
      { upsert: true }
    );

    // Resolve carte
    const carte = await db.collection('cartesJeu').findOne({ fichier: niveau_carte || '05-nosql-arena' });

    // Insert nouvelle partie
    const partie = await db.collection('parties').insertOne({
      joueur_id:    joueur._id,
      pseudo_joueur: pseudo,
      genre,
      carte_id:     carte ? carte._id : null,
      niveau_carte: niveau_carte || '05-nosql-arena',
      mode:         'Solo',
      heure_debut:  new Date(),
      heure_fin:    null,
      statut:       'en_cours',
      arme_depart:  arme_depart || 'Fork Standard',
      ammo_type:    ammo_type   || 'plain',
      score:        0,
      kills:        0,
      items_ramasses: 0,
      tirs:         0,
      version_jeu:  'crous-survival-1.0'
    });

    res.json({ ok: true, joueur_id: joueur._id, partie_id: partie.insertedId });
  } catch (err) {
    console.error('/api/session/start:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/session/end ─────────────────────────────────
app.post('/api/session/end', async (req, res) => {
  if (!requireDb(req, res)) return;
  try {
    const { partie_id, raison, score, kills, items_ramasses, tirs } = req.body;
    // statut reflects the real outcome
    const statut = raison === 'victoire' ? 'victoire'
                 : raison === 'mort'     ? 'defaite'
                 : 'terminee';
    await db.collection('parties').updateOne(
      { _id: new ObjectId(partie_id) },
      { $set: { heure_fin: new Date(), statut, raison_fin: raison, score, kills, items_ramasses, tirs } }
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('/api/session/end:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/transaction ─────────────────────────────────
// Called from the weapon shop — writes to transactionsAchats + inventaires
app.post('/api/transaction', async (req, res) => {
  if (!requireDb(req, res)) return;
  try {
    const { pseudo, genre, objet_id, nom_objet, rarete, prix, moyen_paiement, stats_objet, ammo_type } = req.body;

    // Find joueur (may be mid-session, upsert just in case)
    const joueurResult = await db.collection('joueurs').findOneAndUpdate(
      { pseudo },
      {
        $set: { genre, derniere_connexion: new Date() },
        $setOnInsert: {
          email: `${pseudo.toLowerCase().replace(/\s/g,'')}@crous-survival.game`,
          niveau: 1,
          rang: 'Bronze',
          date_creation: new Date(),
          parties_jouees: 0
        }
      },
      { upsert: true, returnDocument: 'after' }
    );
    const joueur = joueurResult.value || joueurResult;

    // Insert transaction
    await db.collection('transactionsAchats').insertOne({
      joueur_id:      joueur._id,
      pseudo,
      genre,
      date_achat:     new Date(),
      montant_total:  prix,
      objets_achetes: [objet_id],
      noms_objets:    [nom_objet],
      rarete,
      moyen_paiement: moyen_paiement || 'Monnaie virtuelle',
      statut:         'completee',
      devise:         'Crédits virtuels',
      stats_objet,
      ammo_type
    });

    // Update inventaire — add the new item
    await db.collection('inventaires').updateOne(
      { joueur_id: joueur._id },
      {
        $addToSet: {
          objets_possedes: objet_id,
          equipements_sauvegardes: nom_objet
        },
        $inc: { slots_utilises: 1 },
        $set: {
          derniere_modification: new Date(),
          monnaie_virtuelle_restante: 3000 - prix
        }
      },
      { upsert: true }
    );

    // Also log as event in telemetrie
    await db.collection('evenementsTelemetrie').insertOne({
      pseudo_joueur:  pseudo,
      genre,
      type_evenement: 'achat',
      horodatage:     new Date(),
      donnees_evenement: {
        personnage:  pseudo,
        genre,
        objet:       objet_id,
        nom_objet,
        rarete,
        prix,
        ammo_type,
        description: `${pseudo} achète ${nom_objet} (${rarete}) pour ${prix} crédits`
      }
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('/api/transaction:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/event ───────────────────────────────────────
app.post('/api/event', async (req, res) => {
  if (!requireDb(req, res)) return;
  try {
    const { partie_id, joueur_id, pseudo_joueur, genre, type_evenement, donnees_evenement } = req.body;

    const doc = {
      partie_id:         partie_id  ? new ObjectId(partie_id)  : null,
      joueur_id:         joueur_id  ? new ObjectId(joueur_id)  : null,
      pseudo_joueur:     pseudo_joueur || null,
      genre:             genre || null,
      type_evenement,
      horodatage:        new Date(),
      donnees_evenement: donnees_evenement || {}
    };

    const result = await db.collection('evenementsTelemetrie').insertOne(doc);

    // Side-effects: update partie counters
    if (partie_id) {
      const inc = {};
      if (type_evenement === 'kill')        inc.kills          = 1;
      if (type_evenement === 'item_pickup') inc.items_ramasses = 1;
      if (type_evenement === 'shoot')       inc.tirs           = 1;
      if (Object.keys(inc).length > 0) {
        await db.collection('parties').updateOne(
          { _id: new ObjectId(partie_id) },
          { $inc: inc }
        );
      }
    }

    res.json({ ok: true, id: result.insertedId });
  } catch (err) {
    console.error('/api/event:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── GET /api/events/live ──────────────────────────────────
app.get('/api/events/live', async (req, res) => {
  if (!requireDb(req, res)) return;
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const events = await db.collection('evenementsTelemetrie')
      .find({})
      .sort({ horodatage: -1 })
      .limit(limit)
      .toArray();
    res.json(events);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── GET /api/stats ────────────────────────────────────────
app.get('/api/stats', async (req, res) => {
  if (!requireDb(req, res)) return;
  try {
    const [totalEvents, totalJoueurs, totalParties, byType] = await Promise.all([
      db.collection('evenementsTelemetrie').countDocuments(),
      db.collection('joueurs').countDocuments(),
      db.collection('parties').countDocuments(),
      db.collection('evenementsTelemetrie').aggregate([
        { $group: { _id: '$type_evenement', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]).toArray()
    ]);
    res.json({ totalEvents, totalJoueurs, totalParties, byType });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── GET /api/leaderboard ──────────────────────────────────
app.get('/api/leaderboard', async (req, res) => {
  if (!requireDb(req, res)) return;
  try {
    const board = await db.collection('parties').aggregate([
      { $match: { statut: 'terminee' } },
      { $group: {
          _id:            '$pseudo_joueur',
          total_kills:    { $sum: '$kills' },
          total_parties:  { $sum: 1 },
          meilleur_score: { $max: '$score' },
          total_tirs:     { $sum: '$tirs' }
      }},
      { $sort: { meilleur_score: -1 } },
      { $limit: 10 }
    ]).toArray();
    res.json(board);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Start ─────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════════════╗`);
  console.log(`║   Crous Survival × MongoDB — NoSQL Demo          ║`);
  console.log(`╠══════════════════════════════════════════════╣`);
  console.log(`║   Jeu        → http://localhost:${PORT}/game.html ║`);
  console.log(`║   Stats API  → http://localhost:${PORT}/api/stats  ║`);
  console.log(`║   Leaderboard→ http://localhost:${PORT}/api/leaderboard ║`);
  console.log(`╚══════════════════════════════════════════════╝\n`);
});
