# Changelog

## [1.2.0] - 2026-12-24

### Added

- 🤖 **`--init --yes --from <json>`**: crea los archivos sin preguntas, con las respuestas de un archivo JSON
- 🚦 **Códigos de salida**: `2` si faltan respuestas o no son válidas, `1` para cualquier otro error (antes algunos errores salían con `0`)
- 📅 **Carpeta `proj-images/progress/`** para capturas del progreso, con el nombre `YYYY-MM-DD-<slug>.webp`
- 🙈 `portfolio: false` en `.project-metadata.mdx` deja el proyecto fuera del portfolio

### Changed

- ⏭️ Sin los secrets del portfolio, el workflow se salta la sincronización con un aviso en vez de fallar
- 🚨 La sincronización falla en rojo si el portfolio no responde `200` (antes una clave rechazada o una redirección terminaban en verde)
- ⬆️ Los workflows usan `setup-bun@v2`, que descarga Bun desde GitHub y no depende de bun.sh

### Fixed

- 🐛 Los valores con comillas, `: ` o `#` ya no rompen el frontmatter de `.project-metadata.mdx`
- 🐛 La sincronización con el portfolio enviaba los datos vacíos aunque terminara en verde
- 🐛 Un apóstrofo en el texto del proyecto ya no rompe la sincronización con el portfolio. En proyectos que ya tienes: `da-proj --init` → **Update schema files only**
- 🐛 Los errores se escriben en stderr
- 🐛 `package.json` ya no es `private`, que impedía publicar en npm

## [1.1.4] - 2026-01-14

### Added

- 📊 **Mostrar versión actual** al iniciar el CLI
- 🔔 **Verificación automática de actualizaciones** desde npm
- 💡 **Instrucciones de actualización** cuando hay una nueva versión disponible
- 🧹 **Guía para limpiar caché** de bunx si se usa una versión desactualizada

### Changed

- 🎨 Banner de inicio mejorado con información de versión

## [1.1.0] - 2026-01-14

### Added

- 🚀 GitHub Actions workflow para publicación automática en npm
- 📖 Documentación completa en `docs/NPM-PUBLISH.md`
- 🏷️ Creación automática de git tags al publicar
- ✅ Detección automática de cambios de versión
- 🎥 **Nuevo campo `videos`** para agregar URLs de YouTube a los proyectos
- 🔍 **Detección inteligente de archivos existentes**: El comando `--init` ahora detecta si ya existe `.project-metadata.mdx`
- 🛡️ **Protección de contenido**: Opción para actualizar solo schema/workflow sin sobrescribir contenido existente
- 🎨 **Manejo elegante de Ctrl+C**: Mensaje amigable cuando se cancela el proceso

### Changed

- 📝 README actualizado con instrucciones de publicación
- 🔄 Proceso de publicación ahora completamente automatizado
- ⚙️ Schema JSON actualizado con soporte para videos
- 🎯 Comando `--init` mejorado con opciones interactivas cuando se ejecuta en proyectos existentes

### Fixed

- 🐛 Prevención de sobrescritura accidental de metadata existente

## [1.0.0] - 2026-01-13

### Added

- ✅ Carpeta `proj-images/` se crea automáticamente (nombre específico para evitar confusión)
- ✅ Archivo `proj-images/README.md` con instrucciones para el usuario
- ✅ Archivo `proj-images/.gitkeep` para que git trackee la carpeta vacía
- ✅ Lista de imágenes necesarias en el README de proj-images/
- ✅ Mejores mensajes en "Next steps" mostrando qué imágenes agregar
- ✅ Default path actualizado a `/proj-images/cover.png`

### Changed

- 🔄 Nombre del comando: `create-project-meta` → `da-proj`
- 🔄 Reemplazadas funciones de input custom por `@inquirer/prompts`
- 🔄 Input de tecnologías y detalles ahora usa comma-separated en lugar de línea por línea

### Fixed

- 🐛 Arreglado problema con `Bun.stdin.read()`
- 🐛 Eliminado import `join` no usado
- 🐛 Eliminado parámetro `portfolioUrl` no usado
- 🐛 Arreglados tipos de TypeScript
- 🐛 Eliminado import `checkbox` no usado

## Estructura de archivos generados

Cuando ejecutas `bunx da-proj --init`, se crean:

```
tu-proyecto/
├── .project-metadata.mdx       ← Metadata del proyecto
├── .project-schema.json        ← Schema de validación
├── .github/
│   └── workflows/
│       └── sync-portfolio.yml  ← GitHub Actions workflow
├── proj-images/
│   ├── README.md               ← Instrucciones para imágenes
│   └── .gitkeep                ← Para trackear carpeta vacía
└── README.md                   ← README profesional (si no existe)
```

## Próximas mejoras sugeridas

- [ ] Validar que las URLs sean válidas
- [ ] Opción para generar imágenes placeholder
- [ ] Soporte para múltiples idiomas
- [ ] Template customizable para el MDX
- [ ] Comando para actualizar metadata existente
- [ ] Integración con APIs de imágenes (Unsplash, etc.)
