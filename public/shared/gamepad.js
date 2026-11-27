/**
 * Gamepad Controller Mapper
 * Traduz ações de um controle USB/Bluetooth em eventos virtuais de teclado (keydown/keyup).
 * Isso permite que qualquer jogo funcione com controle sem alterar seu código de movimentação por teclado.
 */

(function() {
    // Estado dos botões simulados
    const keyState = {
        'ArrowLeft': false,
        'ArrowRight': false,
        'ArrowUp': false,
        'ArrowDown': false,
        'KeyA': false,
        'KeyD': false,
        'KeyW': false,
        'KeyS': false,
        'Space': false,
        'Digit1': false,
        'Digit2': false,
        'Digit3': false,
        'Digit4': false
    };

    // Mapeamento de teclas
    function dispatchKey(code, pressed, originalKey = '') {
        if (keyState[code] === pressed) return; // Evita repetições infinitas se já estiver no estado correto

        keyState[code] = pressed;
        
        const eventName = pressed ? 'keydown' : 'keyup';
        const key = originalKey || (code.startsWith('Arrow') ? code.replace('Arrow', '') : code.replace('Key', '').replace('Digit', ''));

        // Disparar o evento no objeto window e document
        const event = new KeyboardEvent(eventName, {
            key: key,
            code: code,
            bubbles: true,
            cancelable: true,
            keyCode: getKeyCode(code),
            which: getKeyCode(code)
        });
        
        window.dispatchEvent(event);
        document.dispatchEvent(event);
    }

    // Retorna keyCodes legados para compatibilidade
    function getKeyCode(code) {
        switch(code) {
            case 'ArrowLeft': return 37;
            case 'ArrowUp': return 38;
            case 'ArrowRight': return 39;
            case 'ArrowDown': return 40;
            case 'Space': return 32;
            case 'KeyA': return 65;
            case 'KeyD': return 68;
            case 'KeyW': return 87;
            case 'KeyS': return 83;
            case 'Digit1': return 49;
            case 'Digit2': return 50;
            case 'Digit3': return 51;
            case 'Digit4': return 52;
            default: return 0;
        }
    }

    // Loop de polling do Gamepad
    function pollGamepad() {
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        let gp = null;
        
        // Acha o primeiro gamepad conectado
        for (let i = 0; i < gamepads.length; i++) {
            if (gamepads[i]) {
                gp = gamepads[i];
                break;
            }
        }

        if (!gp) {
            requestAnimationFrame(pollGamepad);
            return;
        }

        // 1. Movimento Digital / D-Pad
        // No padrão HTML5 Gamepad:
        // Botão 12: D-Pad Cima
        // Botão 13: D-Pad Baixo
        // Botão 14: D-Pad Esquerda
        // Botão 15: D-Pad Direita
        const dpadUp = gp.buttons[12]?.pressed || false;
        const dpadDown = gp.buttons[13]?.pressed || false;
        const dpadLeft = gp.buttons[14]?.pressed || false;
        const dpadRight = gp.buttons[15]?.pressed || false;

        // 2. Movimento Analógico (Eixo 0: Horizontal, Eixo 1: Vertical)
        const axisX = gp.axes[0] || 0;
        const axisY = gp.axes[1] || 0;
        const deadzone = 0.4;

        // Direção Esquerda
        const moveLeft = dpadLeft || (axisX < -deadzone);
        dispatchKey('ArrowLeft', moveLeft, 'ArrowLeft');
        dispatchKey('KeyA', moveLeft, 'a');

        // Direção Direita
        const moveRight = dpadRight || (axisX > deadzone);
        dispatchKey('ArrowRight', moveRight, 'ArrowRight');
        dispatchKey('KeyD', moveRight, 'd');

        // Direção Cima
        const moveUp = dpadUp || (axisY < -deadzone);
        dispatchKey('ArrowUp', moveUp, 'ArrowUp');
        dispatchKey('KeyW', moveUp, 'w');

        // Direção Baixo
        const moveDown = dpadDown || (axisY > deadzone);
        dispatchKey('ArrowDown', moveDown, 'ArrowDown');
        dispatchKey('KeyS', moveDown, 's');

        // 3. Botões de Ação (Padrão Xbox: 0=A, 1=B, 2=X, 3=Y)
        // Botão A (0) - Pulo / Ação principal ou Opção 1 no quiz
        const buttonA = gp.buttons[0]?.pressed || false;
        // Botão B (1) - Opção 2 no quiz
        const buttonB = gp.buttons[1]?.pressed || false;
        // Botão X (2) - Arremesso de Papel ou Opção 3 no quiz
        const buttonX = gp.buttons[2]?.pressed || false;
        // Botão Y (3) - Opção 4 no quiz
        const buttonY = gp.buttons[3]?.pressed || false;

        // Mapear A para Pulo (Cima), Espaço (Confirmação) e Opção 1
        dispatchKey('Space', buttonA || buttonX, ' ');
        dispatchKey('Digit1', buttonA, '1');

        // Mapear B para Opção 2
        dispatchKey('Digit2', buttonB, '2');

        // Mapear X para Opção 3
        dispatchKey('Digit3', buttonX, '3');

        // Mapear Y para Opção 4
        dispatchKey('Digit4', buttonY, '4');

        // Gatilho Direito (RT / R2 - Botão 7) ou Parachoque Direito (RB / R1 - Botão 5)
        // Também pode ser usado para atirar/arremessar papel no jogo 2
        const shootTrigger = (gp.buttons[7]?.pressed || gp.buttons[5]?.pressed) || false;
        if (shootTrigger) {
            dispatchKey('Space', true, ' ');
        }

        requestAnimationFrame(pollGamepad);
    }

    // Iniciar polling
    window.addEventListener("gamepadconnected", (e) => {
        console.log("Gamepad conectado! ID:", e.gamepad.id);
        // Exibir um pequeno aviso visual temporário se possível
        showGamepadAlert(e.gamepad.id);
    });

    function showGamepadAlert(name) {
        const alertDiv = document.createElement('div');
        alertDiv.style.position = 'fixed';
        alertDiv.style.bottom = '20px';
        alertDiv.style.right = '20px';
        alertDiv.style.background = 'rgba(76, 175, 80, 0.9)';
        alertDiv.style.color = '#fff';
        alertDiv.style.padding = '12px 24px';
        alertDiv.style.borderRadius = '10px';
        alertDiv.style.zIndex = '99999';
        alertDiv.style.fontFamily = 'sans-serif';
        alertDiv.style.fontSize = '14px';
        alertDiv.style.fontWeight = 'bold';
        alertDiv.style.boxShadow = '0 4px 15px rgba(0,0,0,0.3)';
        alertDiv.textContent = `🎮 Controle Conectado: ${name.split(' (')[0]}`;
        document.body.appendChild(alertDiv);
        setTimeout(() => {
            alertDiv.style.transition = 'opacity 0.5s';
            alertDiv.style.opacity = '0';
            setTimeout(() => alertDiv.remove(), 500);
        }, 3000);
    }

    // Iniciar loop de polling
    requestAnimationFrame(pollGamepad);
})();
