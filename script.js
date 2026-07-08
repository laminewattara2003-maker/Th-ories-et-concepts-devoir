const API_URL = "https://script.google.com/macros/s/AKfycbw7uCQXpNrmyx6EbAHzxYcaMJwPAlyu7dXMDMWesF4RQThvXId94eXdFpHrUGpnLWaA/exec";
let totalSeconds = 1200; // 20 min globales
let questionSeconds = 30; // 30s par question
let selectedAnswers = []; 
let serverDatabase = [];
let userIP = "Non détectée";
let currentStudentName = "";
let score = 0;
let i = 0;
let lock = false;
let globalInterval;
let questionInterval;
let liveCountInterval;
let isSubmitting = false; // true dès que la copie est en cours d'envoi : bloque le compteur en direct
let quizStarted = false;  // empêche un double clic sur "Commencer l'examen" de lancer deux minuteurs
let quizFinished = false; // empêche un double envoi de la copie (ex: fin de temps + dernière question au même instant)

// Échappe les caractères HTML sensibles avant d'insérer un texte saisi par un étudiant dans la page
// (protège tous les étudiants qui consultent le classement contre un nom contenant du code HTML/JS)
function escapeHtml(str) {
    if (str === undefined || str === null) return "";
    return String(str).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
let questions = [
    {q:`1- Dans le domaine des soins infirmiers, la personne soignée est appelée :`,o:[`A- Patient`,`B- Client`,`C- Malade`],a:["B"]},
    {q:`2- Vrai ou Faux : Dans son rôle propre, l'infirmier(ère) ou la sage-femme applique les prescriptions radiologiques.`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`3- Parmi les éléments ci-dessous, deux sont des aspects du fonctionnement de l'être humain que l'hospitalisation perturbe. Lesquels ?`,o:[`A- L'intimité`,`B- La sensibilité`,`C- L'autonomie`,`D- L'appétit`],a:["A","C"]},
    {q:`4- Le rôle de l'infirmier(ère) ou de la sage-femme selon Henderson est :`,o:[`A- La supplication auprès de l'individu`,`B- La surveillance auprès de l'individu`,`C- La suppléance auprès de l'individu`],a:["C"]},
    {q:`5- Vrai ou Faux : Selon le Conseil International des Infirmiers(ères), « la santé est un état de parfait bien-être physique, mental et social et non seulement une absence de maladie ou d'infirmité ».`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`6- Vrai ou Faux : Les soins infirmiers sont un ensemble d'activités spécifiques, autonomes et/ou déléguées destinées à répondre aux besoins de santé des personnes saines ou malades, des familles et des collectivités.`,o:[`A- Vrai`,`B- Faux`],a:["A"]},
    {q:`7- Vrai ou Faux : La maladie est l'altération de l'état de santé qui se manifeste par un ensemble de signes ou de symptômes non perceptibles.`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`8- Vrai ou Faux : L'homme est un être biologique, être vivant ayant des aptitudes physiques, intellectuelles, socioculturelles et spirituelles et qui constitue un ensemble de systèmes.`,o:[`A- Vrai`,`B- Faux`],a:["A"]},
    {q:`9- Vrai ou Faux : La santé est le résultat d'une réponse négative de l'individu aux agressions constantes dues aux changements.`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`10- Vrai ou Faux : La personne soignée est le centre d'intérêt des professionnels de santé.`,o:[`A- Vrai`,`B- Faux`],a:["A"]},
    {q:`11- Vrai ou Faux : La maladie est une altération de l'état de santé de la personne, se manifestant par un ensemble de signes et de symptômes perceptibles directement ou non, correspondant à des troubles généraux ou localisés, fonctionnels ou lésionnels, dus à des causes internes ou externes et comportant une évolution.`,o:[`A- Vrai`,`B- Faux`],a:["A"]},
    {q:`12- La source de difficulté se définit comme étant :`,o:[`A- Les interventions infirmières auprès du malade`,`B- Tant empêchement à la satisfaction d'un ou plusieurs besoins`,`C- Les résultats attendus du client après l'activité professionnelle`],a:["B"]},
    {q:`13- Vrai ou Faux : Selon l'OMS, « la santé est un état de parfait bien-être physique, mental et social et non seulement une absence de maladie ou d'infirmité ».`,o:[`A- Vrai`,`B- Faux`],a:["A"]},
    {q:`14- Vrai ou Faux : La démarche de soins de Virginia Henderson est composée de 8 étapes.`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`15- Vrai ou Faux : La promotion de la santé est un soin éducatif.`,o:[`A- Vrai`,`B- Faux`],a:["A"]},
    {q:`16- La cible de l'activité professionnelle de l'infirmier(ère) ou de la sage-femme selon Henderson est :`,o:[`A- Être multidimensionnel ayant 14 besoins fondamentaux`,`B- Être multidimensionnel présentant 14 besoins fondamentaux`,`C- Être vu comme possédant 14 besoins fondamentaux`],a:["A"]},
    {q:`17- Parmi les types de communication ci-dessous, laquelle l'infirmier(ère) ou la sage-femme peut avoir recours dans la pratique des soins avec la personne soignée ?`,o:[`A- Communication verticale`,`B- Communication non verbale`,`C- Communication horizontale`],a:["B"]},
    {q:`18- Dans les types de communication ci-dessous, choisir celle qui doit être utilisée par l'infirmier(ère) ou la sage-femme lors des soins pour établir une relation d'aide avec la personne soignée.`,o:[`A- La communication fonctionnelle`,`B- La communication thérapeutique`,`C- La communication pédagogique ou enseignement au client`],a:["B"]},
    {q:`19- Vrai ou Faux : À la différence d'Abraham Maslow, les besoins fondamentaux de l'homme selon Virginia Henderson obéissent à une hiérarchisation.`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`20- Le modèle conceptuel permet de :`,o:[`A- Expliquer le lien entre la profession infirmière et la profession médicale`,`B- Expliquer à la société la nature de la contribution de l'infirmier(ère) ou de la sage-femme à la vie et à la santé des êtres humains`,`C- Expliquer le rôle des professeurs impliqués dans la formation des futurs agents de santé`],a:["B"]},
    {q:`21- Vrai ou Faux : La relation d'aide est centrée sur le problème que vit la personne soignée.`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`22- Le besoin physiologique est décrit par :`,o:[`A- Virginia Henderson`,`B- Abraham Maslow`,`C- Dorothea Orem`],a:["B"]},
    {q:`23- Vrai ou Faux : Pour Virginia Henderson, le besoin fondamental est un manque.`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`24- Vrai ou Faux : Selon Virginia Henderson, la personne soignée est un être multidimensionnel.`,o:[`A- Vrai`,`B- Faux`],a:["A"]},
    {q:`25- Selon Virginia Henderson, le but de la profession infirmière ou sage-femme est de :`,o:[`A- Connaître et maîtriser les 14 besoins fondamentaux`,`B- Maintenir ou restaurer l'indépendance de l'individu`,`C- Procurer une mort paisible au malade`,`D- Mettre en œuvre les soins palliatifs`],a:["B"]},
    {q:`26- Le modèle conceptuel en soins infirmiers désigne :`,o:[`A- Une référence sur laquelle un agent de santé se base pour prodiguer des soins de qualité`,`B- L'image de ce que l'agent de santé pourrait ou devrait être`,`C- L'image mentale de ce que la profession pourrait ou devrait être`],a:["C"]},
    {q:`27- DUNN décrit le continuum santé-maladie : choisir la bonne proposition.`,o:[`A- Excellente santé, Bonne santé, Santé normale, Mauvaise santé, Très mauvaise santé`,`B- Bonne santé, Excellente santé, Santé normale, Mauvaise santé, Très mauvaise santé, mort`,`C- Excellente santé, Bonne santé, Santé normale, Mauvaise santé, Très mauvaise santé, mort`],a:["C"]},
    {q:`28- Une des propositions ci-dessous fait partie des principes à respecter par l'infirmier ou la sage-femme pour que la relation aidante soit plus efficiente. Pour que la relation d'aide soit efficiente, elle doit :`,o:[`A- Permettre la collecte des données`,`B- Aboutir à l'interrogatoire`,`C- Être centrée sur le client`,`D- Aucune réponse n'est juste`],a:["C"]},
    {q:`29- Vrai ou Faux : La dépendance est la capacité pour la personne à satisfaire elle-même ses besoins fondamentaux.`,o:[`A- Vrai`,`B- Faux`],a:["B"]},
    {q:`30- Lorsque l'individu ne peut pas satisfaire un ou plusieurs besoins, il y a :`,o:[`A- Une dépendance`,`B- Une affection`,`C- Une indépendance`],a:["A"]},
    {q:`31- Le rôle de suppléance auprès de l'individu est de :`,o:[`A- Assister l'individu à avoir une mort paisible`,`B- Augmenter son manque de connaissances`,`C- Faire pour l'individu ce qu'il ne peut pas faire de lui-même`],a:["C"]},
    {q:`32- Vrai ou Faux : L'indépendance dans la satisfaction du besoin fondamental est le fondement du modèle conceptuel de Virginia Henderson.`,o:[`A- Vrai`,`B- Faux`],a:["A"]},
    {q:`33- Quel est le besoin fondamental selon Abraham Maslow qui est commun à tous les êtres humains ?`,o:[`A- Manger et boire`,`B- Amour et appartenance`,`C- Se récréer et se distraire`],a:["A"]}
];
// Mélange aléatoire des questions à chaque rechargement (algorithme de Fisher-Yates)
for (let idx = questions.length - 1; idx > 0; idx--) {
    const j = Math.floor(Math.random() * (idx + 1));
    [questions[idx], questions[j]] = [questions[j], questions[idx]];
}
window.onload = function() {
    fetch('https://api.ipify.org?format=json')
    .then(res => res.json())
    .then(ipData => { userIP = ipData.ip; checkUserStatus(); })
    .catch(() => { checkUserStatus(); });

    // Rafraîchit le nombre d'étudiants déjà évalués toutes les 30s (écran de connexion + pendant l'examen)
    liveCountInterval = setInterval(refreshLiveCount, 30000);

    document.getElementById("name").addEventListener("keydown", e => {
        if (e.key === "Enter") start();
    });
};

// Récupère le nombre d'étudiants ayant déjà terminé et met à jour les badges visibles à l'écran
function refreshLiveCount() {
    if (isSubmitting) return; // n'interfère jamais avec l'envoi de la copie en cours
    fetch(API_URL)
    .then(res => res.json())
    .then(data => {
        if (isSubmitting) return; // vérification supplémentaire si l'envoi a démarré entre-temps
        serverDatabase = data;
        let loginBadge = document.getElementById("count-students-login");
        if (loginBadge) loginBadge.innerText = `👥 ${data.length} étudiant(s) ont déjà composé`;
        let quizValue = document.getElementById("live-count-value");
        if (quizValue) quizValue.innerText = data.length;
    })
    .catch(() => {});
}

function checkUserStatus() {
    fetch(API_URL)
    .then(res => res.json())
    .then(data => {
        serverDatabase = data;
        document.getElementById("count-students-login").innerText = `👥 ${data.length} étudiant(s) ont déjà composé`;
        let aujourdhui = new Date().toDateString();
        let dejaSoumis = data.find(row => row.ip === userIP && row.date && new Date(row.date).toDateString() === aujourdhui);
        if (dejaSoumis) { showSavedResults(dejaSoumis); } 
        else {
            document.getElementById("loading-screen").style.display = "none";
            document.getElementById("login").style.display = "flex";
            document.getElementById("name").focus();
        }
    })
    .catch(() => {
        document.getElementById("loading-screen").style.display = "none";
        document.getElementById("login").style.display = "flex";
        document.getElementById("name").focus();
    });
}

function handleBeforeUnload(e) {
    e.preventDefault();
    e.returnValue = '';
}

function start() {
    if (quizStarted) return;
    currentStudentName = document.getElementById("name").value.trim();
    if (!currentStudentName) { alert("Nom complet requis"); return; }
    let nomExiste = serverDatabase.find(row => row.nom && row.nom.trim().toLowerCase() === currentStudentName.toLowerCase());
    if (nomExiste) { showSavedResults(nomExiste); return; }
    quizStarted = true;
    document.getElementById("login").style.display = "none";
    document.getElementById("quiz").style.display = "flex";
    document.getElementById("student").innerText = currentStudentName;
    window.addEventListener("beforeunload", handleBeforeUnload);
    startGlobalTimer();
    load();
}

function startGlobalTimer() {
    globalInterval = setInterval(() => {
        totalSeconds--;
        let min = Math.floor(totalSeconds / 60);
        let sec = totalSeconds % 60;
        let globalEl = document.getElementById("global-timer");
        globalEl.innerText = `⏱ Global : ${min}:${sec < 10 ? '0' : ''}${sec}`;
        globalEl.classList.toggle("time-low", totalSeconds <= 60);
        if (totalSeconds <= 0) {
            clearInterval(globalInterval); clearInterval(questionInterval);
            alert("⏰ Temps global écoulé ! Copie envoyée."); finish();
        }
    }, 1000);
}

function load() {
    lock = false; selectedAnswers = []; questionSeconds = 30;
    let questionTimerEl = document.getElementById("question-timer");
    questionTimerEl.innerText = `⏳ Question : ${questionSeconds}s`;
    questionTimerEl.classList.remove("time-critical");
    let q = questions[i];
    let typeBadge = document.getElementById("quiz-type");
    let validateBtn = document.getElementById("btn-validate");
    if (q.a.length === 1) {
        typeBadge.innerText = "QCD : Choix unique direct"; typeBadge.style.background = "#4453d8"; validateBtn.style.display = "none";
    } else {
        typeBadge.innerText = "QCM : Choix multiple (" + q.a.length + " réponses)"; typeBadge.style.background = "#f2994a"; validateBtn.style.display = "block";
        validateBtn.disabled = true;
    }
    document.getElementById("question-counter").innerText = `Question ${i + 1} / ${questions.length}`;
    document.getElementById("question").innerText = q.q;
    let box = document.getElementById("options"); box.innerHTML = "";
    q.o.forEach(opt => {
        let b = document.createElement("button"); b.className = "option"; b.innerText = opt;
        b.onclick = () => selectOption(b, opt.charAt(0)); box.appendChild(b);
    });
    document.getElementById("bar").style.width = ((i / questions.length) * 100) + "%";

    clearInterval(questionInterval);
    questionInterval = setInterval(() => {
        questionSeconds--;
        questionTimerEl.innerText = `⏳ Question : ${questionSeconds}s`;
        questionTimerEl.classList.toggle("time-critical", questionSeconds <= 10 && questionSeconds > 0);
        if (questionSeconds <= 0) {
            clearInterval(questionInterval); lock = true;
            questions[i].userSelection = selectedAnswers;
            displayColors(questions[i].a, selectedAnswers); nextQuestion();
        }
    }, 1000);
}

function selectOption(buttonElement, letter) {
    if (lock) return;
    let q = questions[i];
    if (q.a.length === 1) { clearInterval(questionInterval); validateQCD(letter); } 
    else {
        if (selectedAnswers.includes(letter)) {
            selectedAnswers = selectedAnswers.filter(item => item !== letter);
            buttonElement.classList.remove("selected-opt");
        } else { selectedAnswers.push(letter); buttonElement.classList.add("selected-opt"); }
        document.getElementById("btn-validate").disabled = selectedAnswers.length === 0;
    }
}

function validateQCD(val) {
    lock = true; let correctList = questions[i].a; let isCorrect = correctList.includes(val);
    questions[i].userSelection = [val]; displayColors(correctList, [val]);
    if (isCorrect) score++; nextQuestion();
}

function validateQCM() {
    if (lock) return;
    if (selectedAnswers.length === 0) { alert("Sélectionnez au moins une option !"); return; }
    clearInterval(questionInterval); lock = true; let correctList = questions[i].a;
    let isFullyCorrect = ([...correctList].sort().join(",") === [...selectedAnswers].sort().join(","));
    questions[i].userSelection = selectedAnswers; displayColors(correctList, selectedAnswers);
    if (isFullyCorrect) score++; nextQuestion();
}

function displayColors(correctList, selectedList) {
    document.querySelectorAll(".option").forEach(btn => {
        btn.disabled = true; let letter = btn.innerText.charAt(0);
        if (correctList.includes(letter)) { btn.className = "option correct"; }
        else if (selectedList.includes(letter)) { btn.className = "option wrong"; }
    });
}

function nextQuestion() {
    setTimeout(() => {
        i++; if (i >= questions.length) { clearInterval(globalInterval); clearInterval(questionInterval); finish(); } else { load(); }
    }, 1000);
}

function finish() {
    if (quizFinished) return;
    quizFinished = true;
    isSubmitting = true;
    clearInterval(liveCountInterval);
    window.removeEventListener("beforeunload", handleBeforeUnload);
    let noteSur20 = ((score / questions.length) * 20).toFixed(2);
    document.getElementById("quiz").style.display = "none";
    document.getElementById("loading-screen").style.display = "flex";
    document.getElementById("loading-screen").innerHTML = `<h3>Transmission de votre copie sécurisée...</h3>`;
    submitScore(noteSur20);
}

// Envoie la copie au serveur. Comme la requête est en mode "no-cors", on ne peut
// jamais savoir directement si l'enregistrement a réussi : on doit le vérifier
// nous-mêmes juste après, en relisant les données (voir confirmAndShowResults).
function submitScore(noteSur20) {
    fetch(`${API_URL}?ip=${userIP}`, {
        method: "POST", mode: "no-cors", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "nom": currentStudentName, "score": `${score}/${questions.length}`, "note": `${noteSur20}/20` })
    })
    .then(() => { confirmAndShowResults(currentStudentName, noteSur20, score, 0); })
    .catch(() => { confirmAndShowResults(currentStudentName, noteSur20, score, 0); });
}

// Recharge le classement et vérifie que l'étudiant y figure bien avant d'afficher
// le résultat comme "confirmé". Si l'entrée est absente (échec silencieux de l'envoi
// en no-cors, ou léger délai de propagation côté Google Sheets), on retente
// automatiquement quelques fois avant d'avertir clairement l'utilisateur.
function confirmAndShowResults(studentName, finalNote, finalScore, attempt) {
    fetch(API_URL).then(res => res.json()).then(data => {
        serverDatabase = data;
        let saved = data.find(row => row.nom && row.nom.trim().toLowerCase() === studentName.trim().toLowerCase());

        if (!saved && attempt < 3) {
            // Pas encore visible côté serveur : on relance l'envoi puis on revérifie après un court délai.
            setTimeout(() => submitScore(finalNote), 1500);
            return;
        }

        buildRankingTable(data);
        buildCorrectionGrid();

        if (!saved) {
            document.getElementById("ranking-table-container").innerHTML =
                "<p style='color:#c0392b; text-align:center;'>⚠️ Nous n'avons pas pu confirmer l'enregistrement de votre copie sur le serveur. Recontactez le formateur si le problème persiste.</p>";
        }

        showResultScreen(studentName, finalNote, finalScore);
    })
    .catch(() => {
        // Impossible de relire le classement (connexion instable) : on prévient sans
        // affirmer à tort que la note a bien été transmise.
        buildCorrectionGrid();
        document.getElementById("ranking-table-container").innerHTML = "<p style='color:#7f8c8d; text-align:center;'>Classement momentanément indisponible. Impossible de confirmer l'enregistrement, vérifiez votre connexion.</p>";
        showResultScreen(studentName, finalNote, finalScore);
    });
}

function showResultScreen(studentName, finalNote, finalScore) {
    document.getElementById("loading-screen").style.display = "none";
    document.getElementById("result-welcome-msg").innerHTML = `Étudiant : <strong>${escapeHtml(studentName)}</strong>.<br>Note finale enregistrée : <strong style="font-size:22px; color:#27ae60;">${finalNote}/20</strong> (${finalScore}/${questions.length}).`;
    document.getElementById("result-screen").style.display = "flex";
}

function showSavedResults(studentRow) {
    document.getElementById("loading-screen").style.display = "none";
    document.getElementById("login").style.display = "none";
    document.getElementById("quiz").style.display = "none";
    document.getElementById("already-done-msg").style.display = "block";
    document.getElementById("result-welcome-msg").innerHTML = `Étudiant : <strong>${escapeHtml(studentRow.nom)}</strong>.<br>Note finale : <strong style="font-size:22px; color:#27ae60;">${escapeHtml(studentRow.note)}</strong> (${escapeHtml(studentRow.score)}).`;
    buildRankingTable(serverDatabase);
    document.getElementById("correction-box").innerHTML = "<p style='color:#7f8c8d; text-align:center;'>La grille de correction détaillée est affichée uniquement lors de la soumission initiale de la copie pour des raisons de sécurité.</p>";
    document.getElementById("result-screen").style.display = "flex";
}

function buildRankingTable(data) {
    if (!data || data.length === 0) { document.getElementById("ranking-table-container").innerHTML = "<p>Aucune note.</p>"; return; }
    data.sort((a, b) => parseFloat(b.note) - parseFloat(a.note));
    let tableHtml = `<table class="rank-table"><tr><th>Rang</th><th>Nom Étudiant</th><th>Note /20</th></tr>`;
    data.forEach((student, index) => {
        let medal = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : (index + 1);
        let isMe = currentStudentName && student.nom && student.nom.trim().toLowerCase() === currentStudentName.trim().toLowerCase();
        tableHtml += `<tr class="${isMe ? 'rank-me' : ''}"><td>${medal}</td><td>${escapeHtml(student.nom) || "Anonyme"}</td><td><strong>${escapeHtml(student.note) || "N/A"}</strong></td></tr>`;
    });
    tableHtml += `</table>`; document.getElementById("ranking-table-container").innerHTML = tableHtml;
}

function buildCorrectionGrid() {
    let html = "";
    questions.forEach((q, index) => {
        let userSel = q.userSelection || [];
        let isCorrect = ([...q.a].sort().join(",") === [...userSel].sort().join(","));
        let color = isCorrect ? "#d4edda" : "#f8d7da";
        let correctTexts = q.o.filter(opt => q.a.includes(opt.charAt(0))).join(' | ');
        let userTexts = userSel.length > 0 ? q.o.filter(opt => userSel.includes(opt.charAt(0))).join(' | ') : "Aucune réponse / Temps écoulé";
        html += `
        <div style="background:${color}; padding:10px; margin-bottom:10px; border-radius:6px; font-size:13px; border-left:5px solid ${isCorrect ? '#2ecc71':'#e74c3c'}">
            <b>Q${index + 1} : ${q.q}</b><br>
            <span style="color:#27ae60;">✔ Réponse correcte : ${correctTexts}</span><br>
            <span style="color:${isCorrect ? '#27ae60':'#c0392b'};">❌ Votre choix : ${userTexts}</span>
        </div>`;
    });
    document.getElementById("correction-box").innerHTML = html;
}
