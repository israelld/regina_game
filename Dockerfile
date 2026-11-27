FROM node:20-alpine

# Instalar dependências para compilar pacotes nativos (necessário para sqlite3 em alpine se binaries não funcionarem)
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copiar arquivos de dependências
COPY package*.json ./

# Instalar dependências
RUN npm install

# Copiar o restante da aplicação
COPY . .

# Expor a porta padrão
EXPOSE 8080

# Definir volume para persistência de dados
VOLUME [ "/app/data" ]

# Iniciar a aplicação
CMD [ "npm", "start" ]
