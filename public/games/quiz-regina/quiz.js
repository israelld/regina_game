'use strict';

const letters = ['A', 'B', 'C'];
const moduleSize = 5;
const params = new URLSearchParams(location.search);
const playerId = Number(params.get('player_id'));
const stage = document.getElementById('stage');
const position = document.getElementById('position');
const progress = document.getElementById('progress');
const prompt = document.getElementById('prompt');
const options = document.getElementById('options');
const feedback = document.getElementById('feedback');
const next = document.getElementById('next');
const island = document.getElementById('island');
const round = document.getElementById('round');
const stops = document.getElementById('stops');
const playStage = document.getElementById('play-stage');
const backMap = document.getElementById('back-map');
const roundRanking = document.getElementById('round-ranking');
const rankedPlayer = Number.isSafeInteger(playerId) && playerId > 0;
const progressKey = `piaui-island-progress:${rankedPlayer ? playerId : 'visitante'}`;

let questions = [];
let moduleIndex = 0;
let selectedStage = 0;
let clearedStages = 0;
let questionIndex = 0;
let correct = 0;
let startedAt;
let nextAction;
let optionButtons = [];
let stopButtons = [];

function phaseRanking(index) {
    return `/?ranking=quiz_regina&fase=${index + 1}#rankings`;
}

function selectStage(index) {
    selectedStage = index;
    stopButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const category = questions[index * moduleSize].category;
    document.getElementById('map-stage').textContent = `Fase ${index + 1} · ${category}`;
    playStage.textContent = index < clearedStages ? 'Jogar novamente' : 'Jogar fase';
    document.getElementById('map-ranking').href = phaseRanking(index);
}

function showMap() {
    round.hidden = true;
    island.hidden = false;
    document.getElementById('map-progress').textContent = `${clearedStages} de ${islandStops.length} fases concluídas`;
    stopButtons.forEach((button, index) => {
        button.disabled = index > clearedStages;
        button.classList.toggle('is-cleared', index < clearedStages);
        button.setAttribute('aria-label', `Fase ${index + 1}, ${index < clearedStages ? 'concluída' : button.disabled ? 'bloqueada' : 'disponível'}`);
        button.textContent = index < clearedStages ? '✓' : index + 1;
    });
    selectStage(Math.min(clearedStages, islandStops.length - 1));
    stopButtons[selectedStage].focus();
}

function showAction(label, action) {
    next.textContent = label;
    nextAction = action;
    next.hidden = false;
}

function startModule() {
    island.hidden = true;
    round.hidden = false;
    backMap.hidden = false;
    roundRanking.hidden = true;
    startedAt = performance.now();
    questionIndex = 0;
    correct = 0;
    showQuestion();
}

function showQuestion() {
    const question = questions[moduleIndex * moduleSize + questionIndex];
    stage.textContent = `Fase ${moduleIndex + 1} de ${islandStops.length} · ${question.category}`;
    position.textContent = `Pergunta ${questionIndex + 1} de ${moduleSize}`;
    progress.hidden = false;
    progress.max = moduleSize;
    progress.value = questionIndex;
    prompt.textContent = question.prompt;
    feedback.textContent = '';
    next.hidden = true;
    options.replaceChildren();
    optionButtons = question.options.map((text, index) => {
        const button = document.createElement('button');
        const letter = document.createElement('strong');
        button.type = 'button';
        button.className = 'quiz-option';
        letter.textContent = letters[index];
        button.append(letter, document.createTextNode(text));
        button.addEventListener('click', () => answer(question, index));
        options.append(button);
        return button;
    });
    prompt.focus();
}

function answer(question, selected) {
    if (selected === question.correct) {
        correct++;
        advanceQuestion();
        return;
    }

    progress.value = questionIndex + 1;
    optionButtons.forEach(button => { button.disabled = true; });
    optionButtons[question.correct].classList.add('is-correct');
    optionButtons[selected].classList.add('is-incorrect');
    const solution = `Resposta correta: ${letters[question.correct]}) ${question.options[question.correct]}`;
    feedback.textContent = [solution, question.explanation].filter(Boolean).join(' ');
    showAction(questionIndex + 1 === moduleSize ? 'Ver resultado da fase' : 'Próxima pergunta', advanceQuestion);
    next.focus();
}

function advanceQuestion() {
    questionIndex++;
    progress.value = questionIndex;
    if (questionIndex === moduleSize) showModuleResult();
    else showQuestion();
}

async function showModuleResult() {
    const passed = correct === moduleSize;
    options.replaceChildren();
    optionButtons = [];
    position.textContent = `${correct} de ${moduleSize} acertos`;
    prompt.textContent = passed ? 'Fase concluída!' : 'Tente novamente';
    prompt.focus();
    if (!passed) {
        feedback.textContent = 'Acerte as cinco perguntas na mesma tentativa para liberar a próxima fase.';
        showAction('Repetir fase', startModule);
        return;
    }

    clearedStages = Math.max(clearedStages, moduleIndex + 1);
    try {
        localStorage.setItem(progressKey, String(clearedStages));
    } catch { /* O progresso permanece disponível na partida atual. */ }
    const seconds = Math.round((performance.now() - startedAt) / 1000);
    const elapsed = `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
    const summary = moduleIndex === islandStops.length - 1
        ? `Você completou Piauí Island! Última fase em ${elapsed}.`
        : `Cinco acertos em ${elapsed}. Você pode seguir ou voltar ao mapa.`;
    feedback.textContent = summary;
    next.hidden = true;
    backMap.disabled = true;
    roundRanking.href = phaseRanking(moduleIndex);
    if (rankedPlayer) {
        feedback.textContent = `${summary} Salvando no ranking…`;
        try {
            const response = await fetch('/api/score', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    jogador_id: playerId,
                    jogo_id: `quiz_regina_fase_${moduleIndex + 1}`,
                    score: moduleSize,
                    tempo_segundos: seconds,
                    nivel_completo: moduleIndex + 1
                }),
                signal: AbortSignal.timeout(8000)
            });
            if (!response.ok) throw new Error('Falha ao salvar pontuação');
            feedback.textContent = `${summary} Resultado salvo no ranking da fase.`;
        } catch {
            feedback.textContent = `${summary} O resultado desta tentativa não foi salvo no ranking.`;
        }
    } else {
        feedback.textContent = `${summary} Entre pelo cadastro do portal para participar do ranking.`;
    }
    backMap.disabled = false;
    roundRanking.hidden = false;
    if (moduleIndex + 1 < islandStops.length) {
        showAction('Próxima fase', () => {
            moduleIndex++;
            startModule();
        });
    }
}

next.addEventListener('click', () => nextAction());
backMap.addEventListener('click', showMap);
playStage.addEventListener('click', () => {
    moduleIndex = selectedStage;
    startModule();
});
window.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!event.isTrusted && event.target !== document) return;
    if (!island.hidden) {
        if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(event.code)) {
            const delta = ['ArrowLeft', 'ArrowUp'].includes(event.code) ? -1 : 1;
            const index = Math.max(0, Math.min(selectedStage + delta, clearedStages, islandStops.length - 1));
            event.preventDefault();
            selectStage(index);
            stopButtons[index].focus();
        }
        if (!event.isTrusted && event.code === 'Space') playStage.click();
        return;
    }
    if (event.isTrusted && /^[123]$/.test(event.key)) {
        optionButtons[Number(event.key) - 1]?.click();
    }
    if (event.code === 'ArrowDown' || event.code === 'ArrowUp') {
        const active = optionButtons.filter(button => !button.disabled);
        if (!active.length) return;
        const current = active.indexOf(document.activeElement);
        const delta = event.code === 'ArrowDown' ? 1 : -1;
        const index = current < 0 ? (delta > 0 ? 0 : active.length - 1) : (current + delta + active.length) % active.length;
        event.preventDefault();
        active[index].focus();
    }
    if (!event.isTrusted && event.code === 'Space') {
        if ([backMap, roundRanking].includes(document.activeElement)) document.activeElement.click();
        else if (!next.hidden) next.click();
        else if (optionButtons.includes(document.activeElement)) document.activeElement.click();
    }
});

async function loadQuiz() {
    next.hidden = true;
    prompt.textContent = 'Carregando perguntas…';
    try {
        const response = await fetch('questions.json');
        if (!response.ok) throw new Error('Banco de questões indisponível');
        questions = await response.json();
        if (questions.length !== islandStops.length * moduleSize) throw new Error('Banco incompleto');
        try {
            const saved = Number(localStorage.getItem(progressKey));
            if (Number.isInteger(saved) && saved >= 0 && saved <= islandStops.length) clearedStages = saved;
            if (rankedPlayer) localStorage.setItem('piaui-island-player', String(playerId));
        } catch { /* O armazenamento local pode estar desabilitado. */ }
        const canvas = document.getElementById('landscape');
        drawIsland(canvas);
        stopButtons = islandStops.map(([x, y], index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'map-stop';
            button.style.left = `${x / canvas.width * 100}%`;
            button.style.top = `${y / canvas.height * 100}%`;
            button.addEventListener('click', () => selectStage(index));
            return button;
        });
        stops.replaceChildren(...stopButtons);
        showMap();
    } catch {
        prompt.textContent = 'Não foi possível carregar as perguntas.';
        showAction('Tentar novamente', loadQuiz);
    }
}

loadSidebarImages();
loadQuiz();
