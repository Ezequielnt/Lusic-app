# Cómo contribuir a Lusic

¡Gracias por tu interés!

## Flujo de trabajo

1. Haz un fork del repositorio y crea una rama desde `main`: `feat/nombre-corto`, `fix/nombre-corto`, `docs/...`.
2. Usa [Conventional Commits](https://www.conventionalcommits.org/es/) en los mensajes:
   - `feat: añadir búsqueda de álbumes`
   - `fix: corregir cálculo de la nota media`
   - `docs: actualizar README`
   - Otros tipos: `chore`, `refactor`, `test`, `style`.
3. Abre un Pull Request contra `main` con una descripción clara de lo que cambia y por qué.

## Reglas

- No subas secretos ni archivos `.env`.
- Respeta los términos de uso de las APIs externas (límite de 1 petición por segundo en MusicBrainz y User-Agent identificable).
- Al contribuir aceptas que tu código se publique bajo la licencia [AGPL-3.0](LICENSE).
