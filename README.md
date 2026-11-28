# Lusic

Red social para puntuar, reseñar y descubrir álbumes y artistas. Proyecto **sin fines de lucro** y de **código abierto**.

## Fuentes de datos

- [MusicBrainz](https://musicbrainz.org/doc/MusicBrainz_API): metadatos de artistas y lanzamientos (CC0)
- [Cover Art Archive](https://coverartarchive.org/): portadas
- [Last.fm API](https://www.last.fm/api): información complementaria (uso no comercial)

## Desarrollo local

Requisitos: Docker con Docker Compose y Node.js 24 o superior.

```bash
cp .env.example .env

# Solo la base de datos, con la app corriendo en tu máquina
docker compose up -d
npm install
npm run dev

# O todo dentro de Docker
docker compose --profile app up -d

# Adminer (UI para la base de datos) en http://localhost:8080
docker compose --profile tools up -d
```

## Contribuir

Consulta [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

[GNU AGPL-3.0](LICENSE). Si publicas una versión modificada de Lusic como servicio web, debes ofrecer su código fuente a los usuarios.
