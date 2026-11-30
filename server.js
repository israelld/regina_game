const express = require('express');
const cors = require('cors');
const path = require('path');
const { createHash, timingSafeEqual } = require('node:crypto');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8080;
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE?.trim();
const adminPasswordHash = ADMIN_PASSCODE ? hashPasscode(ADMIN_PASSCODE) : null;

function hashPasscode(passcode) {
    return createHash('sha256').update(passcode).digest();
}

// Middleware
app.use(cors());
// Duas imagens de 5 MiB ocupam cerca de 13,4 MiB após a conversão para Base64.
app.post('/api/config', express.json({ limit: '14mb' }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Banco de dados SQLite
// Salva em /data/database.db se a pasta existir (para Docker Volumes), senão no diretório local
const dbDir = path.join(__dirname, 'data');
const fs = require('fs');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Erro ao conectar ao banco de dados SQLite:', err.message);
    } else {
        console.log('Conectado ao banco de dados SQLite em:', dbPath);
        initializeDatabase();
    }
});

// Inicialização das tabelas
function initializeDatabase() {
    db.serialize(() => {
        // Tabela de jogadores
        db.run(`
            CREATE TABLE IF NOT EXISTS jogadores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                whatsapp TEXT,
                instagram TEXT,
                email TEXT,
                criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Tabela de pontuações
        db.run(`
            CREATE TABLE IF NOT EXISTS pontuacoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                jogador_id INTEGER NOT NULL,
                jogo_id TEXT NOT NULL,
                score INTEGER NOT NULL,
                tempo_segundos INTEGER NOT NULL,
                nivel_completo INTEGER,
                criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (jogador_id) REFERENCES jogadores (id)
            )
        `);

        // Tabela de configurações (para salvar as imagens do sidebar em base64)
        db.run(`
            CREATE TABLE IF NOT EXISTS configuracoes (
                chave TEXT PRIMARY KEY,
                valor TEXT NOT NULL
            )
        `);
        console.log('Tabelas do banco de dados inicializadas ou já existentes.');
    });
}

// Rotas da API

// 2. Registro ou login do jogador (antes do jogo começar)
app.post('/api/jogadores', (req, res) => {
    const { nome, whatsapp, instagram, email } = req.body;
    if (!nome) {
        return res.status(400).json({ success: false, message: 'O nome do jogador é obrigatório.' });
    }

    const query = `
        INSERT INTO jogadores (nome, whatsapp, instagram, email)
        VALUES (?, ?, ?, ?)
    `;

    db.run(query, [nome, whatsapp, instagram, email], function(err) {
        if (err) {
            console.error('Erro ao registrar jogador:', err.message);
            return res.status(500).json({ success: false, message: 'Erro interno no banco de dados.' });
        }
        res.status(201).json({
            success: true,
            jogador: {
                id: this.lastID,
                nome,
                whatsapp,
                instagram,
                email
            }
        });
    });
});

// 3. Registro de pontuação
app.post('/api/score', (req, res) => {
    const { jogador_id, jogo_id, score, tempo_segundos, nivel_completo } = req.body;
    
    if (!jogador_id || !jogo_id || score === undefined || tempo_segundos === undefined) {
        return res.status(400).json({ success: false, message: 'Dados insuficientes para registrar pontuação.' });
    }

    const query = `
        INSERT INTO pontuacoes (jogador_id, jogo_id, score, tempo_segundos, nivel_completo)
        VALUES (?, ?, ?, ?, ?)
    `;

    db.run(query, [jogador_id, jogo_id, score, tempo_segundos, nivel_completo || null], function(err) {
        if (err) {
            console.error('Erro ao salvar pontuação:', err.message);
            return res.status(500).json({ success: false, message: 'Erro interno ao salvar pontuação.' });
        }
        res.status(201).json({ success: true, scoreId: this.lastID });
    });
});

// 4. Buscar Leaderboard (Top 10) de um jogo
app.get('/api/leaderboard', (req, res) => {
    const { jogo_id } = req.query;
    if (!jogo_id) {
        return res.status(400).json({ success: false, message: 'O ID do jogo é necessário.' });
    }

    // Regras de classificação:
    // Para 'regulariza_avanca', queremos maior score e menor tempo (tempo_segundos ASC)
    // Para 'entrega_titulos', queremos maior score (quantidade entregue) e menor tempo (ou maior sobrevivência)
    const phaseRanking = /^quiz_regina_fase_[1-9]$/.test(jogo_id);
    const query = phaseRanking ? `
        WITH melhores AS (
            SELECT p.*, ROW_NUMBER() OVER (
                PARTITION BY p.jogador_id ORDER BY p.tempo_segundos ASC, p.id ASC
            ) AS tentativa
            FROM pontuacoes p
            WHERE p.jogo_id = ? AND p.score = 5
        )
        SELECT p.score, p.tempo_segundos, p.nivel_completo, p.criado_em, j.nome, j.instagram
        FROM melhores p
        JOIN jogadores j ON p.jogador_id = j.id
        WHERE p.tentativa = 1
        ORDER BY p.tempo_segundos ASC, p.id ASC
        LIMIT 10
    ` : `
        SELECT p.score, p.tempo_segundos, p.nivel_completo, p.criado_em, j.nome, j.instagram
        FROM pontuacoes p
        JOIN jogadores j ON p.jogador_id = j.id
        WHERE p.jogo_id = ?
        ORDER BY p.score DESC, p.tempo_segundos ASC
        LIMIT 10
    `;

    db.all(query, [jogo_id], (err, rows) => {
        if (err) {
            console.error('Erro ao buscar classificação:', err.message);
            return res.status(500).json({ success: false, message: 'Erro ao carregar classificação.' });
        }
        res.json({ success: true, leaderboard: rows });
    });
});

// 5. Obter configurações do sistema (ex: imagens do sidebar em base64)
app.get('/api/config', (req, res) => {
    db.all(`SELECT chave, valor FROM configuracoes`, [], (err, rows) => {
        if (err) {
            console.error('Erro ao obter configurações:', err.message);
            return res.status(500).json({ success: false, message: 'Erro ao carregar configurações.' });
        }
        const config = {};
        rows.forEach(row => {
            config[row.chave] = row.valor;
        });
        res.json({ success: true, config });
    });
});

function requireAdminPasscode(req, res, next) {
    const { adminPasscode } = req.body ?? {};
    if (!adminPasswordHash) {
        return res.status(503).json({ success: false, message: 'Defina a senha de configurações no servidor.' });
    }
    if (typeof adminPasscode !== 'string' || !timingSafeEqual(hashPasscode(adminPasscode.trim()), adminPasswordHash)) {
        return res.status(403).json({ success: false, message: 'Senha de configurações incorreta.' });
    }
    next();
}

app.post('/api/config/unlock', requireAdminPasscode, (req, res) => {
    res.json({ success: true });
});

app.post('/api/admin/ranking/players', requireAdminPasscode, (req, res) => {
    res.set('Cache-Control', 'no-store');
    db.all(`
        SELECT id, nome FROM jogadores j
        WHERE EXISTS (SELECT 1 FROM pontuacoes p WHERE p.jogador_id = j.id)
        ORDER BY nome COLLATE NOCASE, id
    `, (err, players) => {
        if (err) return res.status(500).json({ success: false, message: 'Não foi possível carregar os jogadores.' });
        res.json({ success: true, players });
    });
});

app.post('/api/admin/ranking/clear', requireAdminPasscode, (req, res) => {
    const { scope, playerId, gameId } = req.body;
    let condition;
    let values = [];

    if (scope === 'player' && Number.isSafeInteger(playerId) && playerId > 0) {
        condition = 'WHERE jogador_id = ?';
        values = [playerId];
    } else if (scope === 'game' && gameId === 'quiz_regina') {
        condition = "WHERE jogo_id = ? OR jogo_id GLOB 'quiz_regina_fase_[1-9]'";
        values = [gameId];
    } else if (scope === 'game' && ['regulariza_avanca', 'entrega_titulos'].includes(gameId)) {
        condition = 'WHERE jogo_id = ?';
        values = [gameId];
    } else if (scope === 'all') {
        condition = '';
    } else {
        return res.status(400).json({ success: false, message: 'Selecione um jogador, um jogo ou o ranking geral.' });
    }

    db.run(`DELETE FROM pontuacoes ${condition}`, values, function (err) {
        if (err) return res.status(500).json({ success: false, message: 'Não foi possível limpar o ranking.' });
        res.json({ success: true, removed: this.changes });
    });
});

const registrationDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' });
const registrationTime = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', timeStyle: 'medium' });

function csvCell(value) {
    const text = String(value ?? '');
    // Alguns valores são interpretados como fórmulas ao abrir o CSV na planilha.
    const safe = typeof value === 'string' && /^[\s\uFEFF]*[=+\-@]/u.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
}

app.post('/api/admin/players/export', requireAdminPasscode, (req, res) => {
    db.all('SELECT id, nome, whatsapp, instagram, email, criado_em FROM jogadores ORDER BY id', (err, players) => {
        if (err) return res.status(500).json({ success: false, message: 'Não foi possível exportar os cadastros.' });
        const rows = [['ID', 'Nome', 'WhatsApp', 'Instagram', 'E-mail', 'Data de cadastro', 'Hora de cadastro (Brasília)']];
        for (const { id, nome, whatsapp, instagram, email, criado_em } of players) {
            // CURRENT_TIMESTAMP do SQLite é registrado em UTC.
            const timestamp = criado_em ? new Date(criado_em.replace(' ', 'T') + 'Z') : null;
            const hasDate = timestamp && !Number.isNaN(timestamp.getTime());
            rows.push([id, nome, whatsapp, instagram, email,
                hasDate ? registrationDate.format(timestamp) : '',
                hasDate ? registrationTime.format(timestamp) : '']);
        }
        const csv = rows.map(row => row.map(csvCell).join(';')).join('\r\n');
        res.set('Cache-Control', 'no-store');
        res.attachment('cadastros-games-regina.csv').type('text/csv').send('\uFEFF' + csv + '\r\n');
    });
});

// 6. Atualizar configurações do sistema
app.post('/api/config', requireAdminPasscode, (req, res) => {
    const { configs } = req.body;
    if (!configs || typeof configs !== 'object') {
        return res.status(400).json({ success: false, message: 'Configurações inválidas.' });
    }

    db.serialize(() => {
        let errorOccurred = false;
        const stmt = db.prepare(`
            INSERT INTO configuracoes (chave, valor)
            VALUES (?, ?)
            ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor
        `);

        for (const [chave, valor] of Object.entries(configs)) {
            stmt.run(chave, valor, (err) => {
                if (err) {
                    console.error(`Erro ao salvar configuração ${chave}:`, err.message);
                    errorOccurred = true;
                }
            });
        }

        stmt.finalize((err) => {
            if (err || errorOccurred) {
                return res.status(500).json({ success: false, message: 'Erro ao salvar algumas configurações.' });
            }
            res.json({ success: true, message: 'Configurações salvas com sucesso.' });
        });
    });
});

// Rota coringa para servir a página principal se for digitado um caminho não existente
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ success: false, message: 'Os dados enviados excedem o limite de tamanho.' });
    }
    next(err);
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
