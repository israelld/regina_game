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
const portal = document.getElementById('portal');

let questions = [];
let moduleIndex = 0;
let questionIndex = 0;
let correct = 0;
let startedAt;
let nextAction;
let optionButtons = [];

function showAction(label, action) {
    next.textContent = label;
    nextAction = action;
    next.hidden = false;
}

function startModule() {
    questionIndex = 0;
    correct = 0;
    showQuestion();
}

function showQuestion() {
    const question = questions[moduleIndex * moduleSize + questionIndex];
    stage.textContent = `Módulo ${moduleIndex + 1} de ${questions.length / moduleSize} · ${question.category}`;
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
    const isCorrect = selected === question.correct;
    correct += Number(isCorrect);
    progress.value = questionIndex + 1;
    optionButtons.forEach(button => { button.disabled = true; });
    optionButtons[question.correct].classList.add('is-correct');
    if (!isCorrect) optionButtons[selected].classList.add('is-incorrect');
    const solution = `Resposta correta: ${letters[question.correct]}) ${question.options[question.correct]}`;
    feedback.textContent = isCorrect ? 'Você acertou!' : [solution, question.explanation].filter(Boolean).join(' ');
    showAction(questionIndex + 1 === moduleSize ? 'Ver resultado do módulo' : 'Próxima pergunta', () => {
        questionIndex++;
        if (questionIndex === moduleSize) showModuleResult();
        else showQuestion();
    });
    next.focus();
}

function showModuleResult() {
    const passed = correct === moduleSize;
    options.replaceChildren();
    optionButtons = [];
    position.textContent = `${correct} de ${moduleSize} acertos`;
    prompt.textContent = passed ? 'Módulo concluído!' : 'Tente novamente';
    feedback.textContent = passed ? 'Você acertou todas as perguntas.' : 'Acerte todas as perguntas na mesma tentativa para avançar.';
    if (!passed) {
        showAction('Repetir módulo', startModule);
    } else if ((moduleIndex + 1) * moduleSize === questions.length) {
        completeQuiz();
    } else {
        showAction('Próximo módulo', () => {
            moduleIndex++;
            startModule();
        });
    }
    prompt.focus();
}

function completeQuiz() {
    const seconds = Math.round((performance.now() - startedAt) / 1000);
    const elapsed = `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
    prompt.textContent = 'Quiz concluído!';
    position.textContent = `${questions.length} de ${questions.length} acertos nos módulos aprovados`;
    const summary = `Você concluiu todos os módulos em ${elapsed}.`;
    feedback.textContent = summary;
    next.hidden = true;

    if (!Number.isSafeInteger(playerId) || playerId < 1) {
        showAction('Voltar ao portal', () => location.assign(portal.href));
        return;
    }

    feedback.textContent = `${summary} Salvando no ranking…`;
    fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            jogador_id: playerId,
            jogo_id: 'quiz_regina',
            score: questions.length,
            tempo_segundos: seconds,
            nivel_completo: questions.length / moduleSize
        })
    }).then(response => {
        if (!response.ok) throw new Error('Falha ao salvar pontuação');
        feedback.textContent = `${summary} Resultado salvo no ranking.`;
    }).catch(() => {
        feedback.textContent = `${summary} O resultado não pôde ser salvo no ranking.`;
    }).finally(() => showAction('Ver ranking', () => location.assign(portal.href)));
}

next.addEventListener('click', () => nextAction());
window.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!event.isTrusted && event.target !== document) return;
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
        if (!next.hidden) next.click();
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
        prompt.textContent = 'Pronto para jogar?';
        feedback.textContent = `${questions.length} perguntas em ${questions.length / moduleSize} módulos. Acerte as cinco perguntas do módulo para avançar.`;
        showAction('Começar quiz', () => {
            startedAt = performance.now();
            startModule();
        });
    } catch {
        prompt.textContent = 'Não foi possível carregar as perguntas.';
        showAction('Tentar novamente', loadQuiz);
    }
}

loadQuiz();
