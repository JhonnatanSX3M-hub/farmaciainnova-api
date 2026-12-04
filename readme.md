# farmacia innova — api rest y frontend vue 3

proyecto integrador de desarrollo web:
- frontend: vue 3 + bootstrap 5 (public/vue-medicamentos.html)
- api rest: node.js + express + mysql2 (server.js) conectada a mariadb (innova)
- backend mvc: laravel + php + blade (~/FarmaciaInnova)
- contenedores y servidor: docker, docker compose y nginx (dockerfile, compose.yaml, nginx/default.conf)

endpoints rest (/api/medicamentos):
- get / — estado de la api
- get /api/medicamentos — listar medicamentos
- get /api/medicamentos/:id — obtener medicamento por codigo
- post /api/medicamentos — registrar medicamento
- put /api/medicamentos/:id — actualizar medicamento
- delete /api/medicamentos/:id — eliminar medicamento

ejecucion local:
1. npm install
2. npm start
