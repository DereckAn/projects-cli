import { input, select } from "@inquirer/prompts";
import { existsSync } from "fs";
import { mkdir, readFile, writeFile } from "fs/promises";
import { generateMDX } from "../generators/mdx.js";
import { generateReadme } from "../generators/readme.js";
import { generateSchema } from "../generators/schema.js";
import { generateWorkflow } from "../generators/workflow.js";
import type { ProjectMetadata } from "../types/index.js";
import { readAnswers } from "../utils/answers.js";
import { colors, log } from "../utils/logger.js";

// Hacer las preguntas del asistente
async function askMetadata(): Promise<ProjectMetadata> {
  // Recopilar información del proyecto
  log.info("Let's set up your project metadata...\n");

  const title = await input({
    message: "Project title",
    default: "My Awesome Project",
  });

  const category = await input({
    message: "Category",
    default: "Web Development",
  });

  const type = (await select({
    message: "Project type",
    choices: [
      { value: "small", name: "Small project" },
      { value: "featured", name: "Featured project" },
    ],
  })) as "featured" | "small";

  const status = (await select({
    message: "Project status",
    choices: [
      { value: "in-progress", name: "In Progress" },
      { value: "active", name: "Active" },
      { value: "archived", name: "Archived" },
    ],
  })) as "active" | "archived" | "in-progress";

  const age = await input({
    message: "Project age (optional)",
    default: "+2 months",
  });

  const demo = await input({
    message: "Demo URL (optional)",
    default: "",
  });

  // Tecnologías - input múltiple
  const techInput = await input({
    message: "Technologies (comma separated)",
    default: "React, TypeScript, Node.js",
  });
  const technologies = techInput
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const coverImage = await input({
    message: "Cover image path",
    default: "/proj-images/cover.png",
  });

  const galleryInput = await input({
    message: "Gallery images (comma separated, optional)",
    default: "",
  });
  const galleryImages = galleryInput
    ? galleryInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  // Videos de YouTube
  const videosInput = await input({
    message: "YouTube video URLs (comma separated, optional)",
    default: "",
  });
  const videos = videosInput
    ? videosInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  let industry, timeline, details;
  if (type === "featured") {
    industry = await input({
      message: "Industry",
      default: "Technology",
    });

    timeline = await input({
      message: "Timeline",
      default: "Still Working",
    });

    const detailsInput = await input({
      message: "Project details (comma separated)",
      default:
        "Built with modern stack, Scalable architecture, Production ready",
    });
    details = detailsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }

  return {
    title,
    category,
    type,
    status,
    age: age || undefined,
    demo: demo || undefined,
    technologies,
    images: {
      cover: coverImage,
      gallery: galleryImages,
    },
    videos: videos.length > 0 ? videos : undefined,
    industry,
    timeline,
    details,
  };
}

// Con answersPath (--yes --from) no hace ninguna pregunta
export async function initCommand(answersPath?: string) {
  const answers = answersPath ? await readAnswers(answersPath) : undefined;

  log.title("🚀 Project Metadata Setup");

  // Verificar que estamos en un repositorio git
  if (!existsSync(".git")) {
    log.error(
      "Not a git repository. Please run this command in a git repository."
    );
    process.exit(1);
  }

  // Verificar si ya existe .project-metadata.mdx
  const metadataExists = existsSync(".project-metadata.mdx");

  if (metadataExists && answers) {
    log.error(".project-metadata.mdx already exists. Nothing was changed.");
    process.exit(1);
  }

  if (metadataExists) {
    log.warn("⚠️  .project-metadata.mdx already exists!");

    const action = await select({
      message: "What would you like to do?",
      choices: [
        {
          value: "update-schema",
          name: "Update schema files only (keeps your content)",
        },
        {
          value: "recreate",
          name: "Recreate metadata file (⚠️  will overwrite existing content)",
        },
        { value: "cancel", name: "Cancel" },
      ],
    });

    if (action === "cancel") {
      log.info("Operation cancelled.");
      process.exit(0);
    }

    if (action === "update-schema") {
      // Solo actualizar archivos de schema y workflow
      log.info("\nUpdating schema and workflow files...");

      try {
        await mkdir(".github/workflows", { recursive: true });
        await writeFile(
          ".github/workflows/sync-portfolio.yml",
          generateWorkflow()
        );
        log.success("Updated .github/workflows/sync-portfolio.yml");

        await writeFile(".project-schema.json", generateSchema());
        log.success("Updated .project-schema.json");

        log.title("✨ Schema files updated!");
        console.log(
          `\n${colors.bright}Your .project-metadata.mdx was not modified.${colors.reset}\n`
        );
        console.log(
          `${colors.cyan}New field available:${colors.reset} You can now add 'videos' field for YouTube URLs\n`
        );
        console.log(
          `Example:\n${colors.yellow}videos:\n  - https://www.youtube.com/watch?v=xxxxx\n  - https://www.youtube.com/watch?v=yyyyy${colors.reset}\n`
        );

        process.exit(0);
      } catch (error) {
        log.error("Failed to update files: " + error);
        process.exit(1);
      }
    }

    // Si eligió recreate, continuar con el flujo normal
    log.warn(
      "⚠️  Proceeding with recreation. Your current content will be overwritten."
    );
  }

  const metadata = answers ?? (await askMetadata());
  const { title } = metadata;
  const { cover: coverImage, gallery: galleryImages } = metadata.images;

  // Contenido inicial del MDX
  const mdxContent = `# ${title}

## Description

[Add your project description here]

## Key Features

- Feature 1
- Feature 2
- Feature 3

## Challenges

[Describe the technical challenges you faced]

## Outcomes

[What did you learn and achieve?]

## Future Improvements

- [ ] Improvement 1
- [ ] Improvement 2
`;

  // Crear archivos
  log.info("\nCreating files...");

  try {
    // .project-metadata.mdx
    await writeFile(".project-metadata.mdx", generateMDX(metadata, mdxContent));
    log.success("Created .project-metadata.mdx");

    // .github/workflows/sync-portfolio.yml
    await mkdir(".github/workflows", { recursive: true });
    await writeFile(".github/workflows/sync-portfolio.yml", generateWorkflow());
    log.success("Created .github/workflows/sync-portfolio.yml");

    // README.md (solo si no existe)
    if (!existsSync("README.md")) {
      await writeFile("README.md", generateReadme(metadata));
      log.success("Created README.md");
    } else {
      log.warn("README.md already exists, skipping");
    }

    // .project-schema.json
    await writeFile(".project-schema.json", generateSchema());
    log.success("Created .project-schema.json");

    // Crear carpeta de imágenes con README
    await mkdir("proj-images/progress", { recursive: true });
    const imagesReadme = `# Project Images Folder

Place your project images here:

- **cover.png/jpg**: Main cover image for your project
- **screenshot1.png/jpg**: Gallery image 1
- **screenshot2.png/jpg**: Gallery image 2
- **screenshot3.png/jpg**: Gallery image 3

## Progress images

Save screenshots of how the project evolves in \`progress/\`, named \`YYYY-MM-DD-<slug>.webp\`:

- \`progress/2026-03-15-first-sketch.webp\`
- \`progress/2026-12-01-login-page.webp\`

The date puts them in order and the slug becomes the title ("login page"). PNG and JPG work too.

## Recommended sizes:

- Cover image: 1200x630px (or 16:9 ratio)
- Screenshots: 1920x1080px or similar

## Tips:

- Use descriptive filenames
- Optimize images before uploading (use tools like TinyPNG)
- Supported formats: PNG, JPG, WebP
- Keep file sizes under 500KB for better performance

## Current images needed:

${coverImage ? `- [ ] ${coverImage}` : ""}
${galleryImages.map((img) => `- [ ] ${img}`).join("\n")}
`;
    await writeFile("proj-images/README.md", imagesReadme);
    await writeFile("proj-images/.gitkeep", "");
    await writeFile("proj-images/progress/.gitkeep", "");
    log.success("Created proj-images/ folder");

    // .gitignore update
    let gitignore = "";
    if (existsSync(".gitignore")) {
      gitignore = await readFile(".gitignore", "utf-8");
    }

    if (!gitignore.includes("node_modules")) {
      gitignore += "\n# Dependencies\nnode_modules/\n";
      await writeFile(".gitignore", gitignore);
      log.success("Updated .gitignore");
    }

    log.title("✨ Setup Complete!");

    console.log(`
${colors.bright}Next steps:${colors.reset}

1. ${colors.cyan}Add images${colors.reset} to the proj-images/ folder:
   - Cover image: ${coverImage}
   ${
     galleryImages.length > 0
       ? galleryImages.map((img) => `- Gallery: ${img}`).join("\n   ")
       : ""
   }

2. ${colors.cyan}Review and edit${colors.reset} .project-metadata.mdx

3. ${colors.cyan}Set up secrets${colors.reset} in GitHub:
   Run: ${colors.yellow}da-proj --secrets${colors.reset}
   
4. ${colors.cyan}Commit and push${colors.reset}:
   ${colors.yellow}git add .
   git commit -m "Add portfolio metadata"
   git push${colors.reset}

${colors.bright}Portfolio will auto-sync on push!${colors.reset} 🎉
    `);
  } catch (error) {
    log.error("Failed to create files: " + error);
    process.exit(1);
  }
}
