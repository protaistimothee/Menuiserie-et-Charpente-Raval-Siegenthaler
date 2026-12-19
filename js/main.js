/* Raval & Siegenthaler – scripts du site (aucune dépendance) */
(function () {
  "use strict";

  /* ---------- Horaires (heure de Suisse) ---------- */
  var JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var MATIN = [420, 720];            // 07:00 – 12:00
  var APRES_MIDI = [795, 1050];      // 13:15 – 17:30
  var APRES_MIDI_VEN = [795, 900];   // 13:15 – 15:00
  var HORAIRES = {
    0: [], 1: [MATIN, APRES_MIDI], 2: [MATIN, APRES_MIDI], 3: [MATIN, APRES_MIDI],
    4: [MATIN, APRES_MIDI], 5: [MATIN, APRES_MIDI_VEN], 6: []
  };

  function maintenantZurich() {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Zurich", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
    }).formatToParts(new Date());
    var get = function (t) { return parts.filter(function (p) { return p.type === t; })[0].value; };
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var h = parseInt(get("hour"), 10) % 24;
    return { jour: map[get("weekday")], minutes: h * 60 + parseInt(get("minute"), 10) };
  }

  function heure(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + "\u00a0h" + (m ? "\u00a0" + (m < 10 ? "0" + m : m) : "");
  }

  function statut() {
    var n = maintenantZurich();
    var plages = HORAIRES[n.jour];
    for (var i = 0; i < plages.length; i++) {
      if (n.minutes >= plages[i][0] && n.minutes < plages[i][1]) {
        return { etat: "ouvert", texte: "Ouvert, jusqu’à " + heure(plages[i][1]) };
      }
    }
    for (var j = 0; j < plages.length; j++) {
      if (n.minutes < plages[j][0]) {
        return { etat: "ferme", texte: "Fermé, réouverture aujourd’hui à " + heure(plages[j][0]) };
      }
    }
    for (var d = 1; d <= 7; d++) {
      var jour = (n.jour + d) % 7;
      if (HORAIRES[jour].length) {
        var quand = d === 1 ? "demain" : JOURS[jour];
        return { etat: "ferme", texte: "Fermé, réouverture " + quand + " à " + heure(HORAIRES[jour][0][0]) };
      }
    }
    return { etat: "ferme", texte: "Fermé" };
  }

  var s = statut();
  document.querySelectorAll("[data-statut]").forEach(function (el) {
    el.dataset.etat = s.etat;
    el.textContent = s.texte;
  });
  var aujourdhui = maintenantZurich().jour;
  document.querySelectorAll("[data-jour]").forEach(function (tr) {
    if (parseInt(tr.dataset.jour, 10) === aujourdhui) tr.classList.add("aujourdhui");
  });

  /* ---------- Menu mobile ---------- */
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var ouvert = nav.classList.toggle("ouvert");
      btn.setAttribute("aria-expanded", String(ouvert));
      btn.textContent = ouvert ? "Fermer" : "Menu";
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("ouvert")) {
        nav.classList.remove("ouvert");
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "Menu";
        btn.focus();
      }
    });
  }

  /* ---------- Comparateur avant / après ---------- */
  document.querySelectorAll(".compare").forEach(function (box) {
    var input = box.querySelector("input[type=range]");
    function set(v) {
      v = Math.max(0, Math.min(100, v));
      box.style.setProperty("--pos", v + "%");
      input.value = v;
      input.setAttribute("aria-valuetext", Math.round(v) + " % de l’image avant");
    }
    function depuisPointeur(e) {
      var r = box.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    }
    var actif = false;
    box.addEventListener("pointerdown", function (e) {
      actif = true;
      box.setPointerCapture(e.pointerId);
      depuisPointeur(e);
    });
    box.addEventListener("pointermove", function (e) { if (actif) depuisPointeur(e); });
    box.addEventListener("pointerup", function () { actif = false; });
    box.addEventListener("pointercancel", function () { actif = false; });
    input.addEventListener("input", function () { set(parseFloat(input.value)); });
    set(50);
  });

  /* ---------- Filtres de réalisations ---------- */
  var filtres = document.querySelectorAll(".filtres button");
  var projets = document.querySelectorAll(".projet");
  filtres.forEach(function (b) {
    b.addEventListener("click", function () {
      filtres.forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      var cat = b.dataset.filtre;
      projets.forEach(function (p) {
        p.hidden = !(cat === "tout" || p.dataset.cat === cat);
      });
    });
  });

  /* ---------- Visionneuse photo ---------- */
  var dlg = document.getElementById("visionneuse");
  if (dlg && typeof dlg.showModal === "function") {
    var img = dlg.querySelector("img");
    var legende = dlg.querySelector(".visionneuse__bas");
    var courant = [], idx = 0, declencheur = null;

    function afficher() {
      var b = courant[idx];
      img.src = b.dataset.grand;
      img.alt = b.dataset.alt || "";
      legende.textContent = (b.dataset.legende || "") + "  (" + (idx + 1) + "/" + courant.length + ")";
    }
    function aller(delta) {
      idx = (idx + delta + courant.length) % courant.length;
      afficher();
    }
    document.querySelectorAll(".photos button").forEach(function (b) {
      b.addEventListener("click", function () {
        var projet = b.closest(".projet");
        courant = Array.prototype.slice.call(projet.querySelectorAll(".photos button"));
        idx = courant.indexOf(b);
        declencheur = b;
        afficher();
        dlg.showModal();
      });
    });
    dlg.querySelector(".v-fermer").addEventListener("click", function () { dlg.close(); });
    dlg.querySelector(".v-prec").addEventListener("click", function () { aller(-1); });
    dlg.querySelector(".v-suiv").addEventListener("click", function () { aller(1); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") aller(-1);
      if (e.key === "ArrowRight") aller(1);
    });
    dlg.addEventListener("close", function () { if (declencheur) declencheur.focus(); });
  }

  /* ---------- Formulaire de contact (ouvre le client mail) ---------- */
  var form = document.getElementById("form-contact");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var sujet = "Demande de devis : " + (d.get("type") || "projet");
      var corps =
        "Nom : " + d.get("nom") + "\n" +
        "Téléphone : " + (d.get("tel") || "-") + "\n" +
        "Email : " + d.get("email") + "\n" +
        "Localité : " + (d.get("lieu") || "-") + "\n\n" +
        d.get("message");
      window.location.href =
        "mailto:info@raval-siegenthaler.ch?subject=" + encodeURIComponent(sujet) +
        "&body=" + encodeURIComponent(corps);
    });
  }

  /* ---------- Année du pied de page ---------- */
  document.querySelectorAll("[data-annee]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
