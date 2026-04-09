/**
 * MONGODB BRIDGE — Crous Survival NoSQL Integration
 * All game events are sent to the Express backend with the
 * real character name (Oussama, Louis, Hasna, Emilie).
 */
"use strict";

var MongoBridge = (function () {

  var API = '';
  var _partieId   = null;
  var _joueurId   = null;
  var _pseudo     = null;
  var _genre      = null;    // 'male' | 'female'
  var _score      = 0;
  var _kills      = 0;
  var _items      = 0;
  var _shots      = 0;

  // ── HTTP helper ─────────────────────────────────────────
  function post(path, data) {
    return fetch(API + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
    .then(function(r) { return r.json(); })
    .catch(function(e) { console.warn('[MongoDB Bridge]', e.message); return {}; });
  }

  // ── Set character (call before startSession) ─────────────
  function setCharacter(pseudo, genre) {
    _pseudo = pseudo;
    _genre  = genre;
  }

  // ── Start session ────────────────────────────────────────
  function startSession(pseudo, genre, niveauCarte, weapon) {
    if (pseudo) { _pseudo = pseudo; _genre = genre; }
    _score = 0; _kills = 0; _items = 0; _shots = 0;

    return post('/api/session/start', {
      pseudo:       _pseudo,
      genre:        _genre,
      niveau_carte: niveauCarte || '05-nosql-arena',
      arme_depart:  weapon ? weapon.nom : 'Fork Standard',
      ammo_type:    weapon ? weapon.ammoType : 'plain'
    }).then(function(res) {
      if (res && res.ok) {
        _partieId = res.partie_id;
        _joueurId = res.joueur_id;
        console.log('[MongoDB] Session démarrée —', _pseudo, '— partie:', _partieId);
      }
    });
  }

  // ── End session ──────────────────────────────────────────
  function endSession(raison) {
    if (!_partieId) return Promise.resolve();
    return post('/api/session/end', {
      partie_id:      _partieId,
      raison:         raison || 'terminee',
      score:          _score,
      kills:          _kills,
      items_ramasses: _items,
      tirs:           _shots
    }).then(function() {
      console.log('[MongoDB] Session terminée:', raison, '— score:', _score);
      _partieId = null;
    });
  }

  // ── Generic event logger ─────────────────────────────────
  function logEvent(type, data) {
    if (!_partieId) return;
    post('/api/event', {
      partie_id:         _partieId,
      joueur_id:         _joueurId,
      pseudo_joueur:     _pseudo,
      genre:             _genre,
      type_evenement:    type,
      donnees_evenement: data || {}
    });
  }

  // ── Specific event helpers ───────────────────────────────

  function onShoot(position, ammoType, bulletsLeft) {
    _shots++;
    _score += 1;
    logEvent('shoot', {
      personnage:   _pseudo,
      genre:        _genre,
      position:     position ? { x: +position.x.toFixed(1), y: +position.y.toFixed(1), z: +position.z.toFixed(1) } : null,
      ammo_type:    ammoType || 'plain',
      bullets_left: bulletsLeft
    });
  }

  function onReload() {
    logEvent('reload', { personnage: _pseudo, genre: _genre });
  }

  function onKill(enemyName, position) {
    _kills++;
    _score += 100;
    logEvent('kill', {
      personnage:  _pseudo,
      genre:       _genre,
      // "Oussama a éliminé Robot" — readable sentence stored in MongoDB
      description: _pseudo + ' a éliminé ' + (enemyName || 'un ennemi'),
      cible:       enemyName || 'Robot',
      position:    position ? { x: +position.x.toFixed(1), z: +position.z.toFixed(1) } : null,
      kills_total: _kills
    });
  }

  function onDamageTaken(amount, hpAfter, source) {
    logEvent('damage_taken', {
      personnage: _pseudo,
      genre:      _genre,
      degats:     amount,
      hp_apres:   hpAfter,
      source:     source || 'inconnu',
      description: _pseudo + ' reçoit ' + amount + ' dégâts (HP restant: ' + Math.max(0, hpAfter) + ')'
    });
  }

  function onItemPickup(itemName, items) {
    _items++;
    _score += 25;
    logEvent('item_pickup', {
      personnage:  _pseudo,
      genre:       _genre,
      objet:       itemName || 'item',
      details:     items,
      items_total: _items,
      description: _pseudo + ' ramasse ' + (itemName || 'un item')
    });
  }

  function onDeath() {
    logEvent('defaite', {
      personnage:  _pseudo,
      genre:       _genre,
      score_final: _score,
      kills:       _kills,
      tirs:        _shots,
      description: _pseudo + ' a été éliminé · score final: ' + _score + ' · kills: ' + _kills
    });
    endSession('mort');
  }

  function onVictoire() {
    logEvent('victoire', {
      personnage:  _pseudo,
      genre:       _genre,
      score_final: _score,
      kills:       _kills,
      tirs:        _shots,
      description: _pseudo + ' a éliminé tous les ennemis · VICTOIRE · score: ' + _score
    });
    endSession('victoire');
  }

  function onLevelComplete(nextLevel) {
    logEvent('level_complete', {
      personnage:      _pseudo,
      genre:           _genre,
      prochain_niveau: nextLevel,
      score:           _score,
      kills:           _kills,
      description:     _pseudo + ' termine le niveau · score: ' + _score
    });
    endSession('level_complete');
  }

  // ── Session stats getter (for the overlay strip) ─────────
  function getSessionStats() {
    return { score: _score, kills: _kills, items: _items, shots: _shots, pseudo: _pseudo };
  }

  return {
    setCharacter:    setCharacter,
    startSession:    startSession,
    endSession:      endSession,
    logEvent:        logEvent,
    onShoot:         onShoot,
    onReload:        onReload,
    onKill:          onKill,
    onDamageTaken:   onDamageTaken,
    onItemPickup:    onItemPickup,
    onDeath:         onDeath,
    onVictoire:      onVictoire,
    onLevelComplete: onLevelComplete,
    getSessionStats: getSessionStats
  };

})();
