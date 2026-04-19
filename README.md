# RunTarget 🏃

Plataforma de análise de performance de corrida integrada com a API do Strava.

## Funcionalidades

- Dashboard com métricas de corrida em tempo real
- Gráficos de evolução de performance (pace, distância, FC)
- Destaques automáticos (melhor ritmo, maior distância, maior elevação)
- Histórico de corridas recentes
- Análise de frequência cardíaca por zonas
- Design responsivo e moderno

## Tecnologias

- **Backend:** Node.js + Express
- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **Gráficos:** Chart.js
- **API:** Strava API v3

## Setup

1. Clone o repositório:
```bash
git clone https://github.com/victorhfurlan/runtarget.git
cd runtarget
```

2. Instale as dependências:
```bash
npm install
```

3. Configure o arquivo `.env`:
```
STRAVA_CLIENT_ID=seu_client_id
STRAVA_CLIENT_SECRET=seu_client_secret
STRAVA_REFRESH_TOKEN=seu_refresh_token
PORT=3000
```

4. Inicie o servidor:
```bash
npm start
```

5. Acesse: `http://localhost:3000`

## Strava API

Para obter suas credenciais, acesse: https://www.strava.com/settings/api

## License

MIT
