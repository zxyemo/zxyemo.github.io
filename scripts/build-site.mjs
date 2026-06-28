import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const escapeAttribute = escapeHtml;

const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));

const linkOrder = ["paper", "code", "website", "video"];

function renderProfileLinks(links) {
  return links
    .map((link) => `          <a href="${escapeAttribute(link.url)}">${escapeHtml(link.label)}</a>`)
    .join("\n          <span>/</span>\n");
}

function renderProfileSection(profile) {
  const introduction = profile.introduction.map((paragraph) => `        <p>${paragraph}</p>`).join("\n");
  const links = renderProfileLinks(profile.links);

  return `    <section class="profile" aria-label="Profile">
      <div class="profile-text">
        <h1>${escapeHtml(profile.name)}</h1>
${introduction}
        <p class="links">
${links}
        </p>
      </div>
      <div class="profile-photo-wrap">
        <img class="profile-photo" src="${escapeAttribute(profile.photo.src)}" alt="${escapeAttribute(profile.photo.alt)}">
      </div>
    </section>`;
}

function renderPublication(publication) {
  const links = linkOrder
    .filter((key) => publication.links?.[key])
    .map((key) => `<a href="${escapeAttribute(publication.links[key])}">${key === "website" ? "website" : key}</a>`)
    .join("\n            /\n            ");
  const note = publication.note ? ` <strong>(${escapeHtml(publication.note)})</strong>` : "";
  const linksParagraph = links ? `\n          <p>${links}</p>` : "";

  return `      <article class="publication">
        <div class="publication-image">
          <img src="${escapeAttribute(publication.image)}" alt="Conference paper placeholder image">
        </div>
        <div class="publication-body">
          <h3>${escapeHtml(publication.title)}</h3>
          <p>${publication.authorsHtml}</p>
          <p><em>${escapeHtml(publication.venue)}</em>, ${escapeHtml(publication.year)}.${note}</p>${linksParagraph}
        </div>
      </article>`;
}

function renderPage({ profile, publications, template, page, heading, publicationActions }) {
  const replacements = {
    "{{AUTHOR}}": escapeAttribute(profile.author),
    "{{DESCRIPTION}}": escapeAttribute(profile.description),
    "{{NAME}}": escapeHtml(profile.name),
    "{{NAV_HOME_CLASS}}": page === "home" ? "active" : "",
    "{{NAV_PUBLICATIONS_CLASS}}": page === "publications" ? "active" : "",
    "{{PROFILE_SECTION}}": page === "home" ? renderProfileSection(profile) : "",
    "{{PUBLICATIONS_HEADING}}": escapeHtml(heading),
    "{{PUBLICATIONS}}": publications.map(renderPublication).join("\n\n"),
    "{{PUBLICATION_ACTIONS}}": publicationActions,
    "{{FOOTER}}": profile.footer,
  };

  let html = template;
  for (const [token, value] of Object.entries(replacements)) {
    html = html.replaceAll(token, value);
  }

  return html;
}

async function build() {
  const [profile, publications, template] = await Promise.all([
    readJson(join(projectRoot, "data", "profile.json")),
    readJson(join(projectRoot, "data", "publications.json")),
    readFile(join(projectRoot, "templates", "index.html"), "utf8"),
  ]);

  const featuredPublications = publications.filter((publication) => publication.featured);

  const homeHtml = renderPage({
    profile,
    publications: featuredPublications,
    template,
    page: "home",
    heading: "Selected Publications",
    publicationActions: `      <div class="publication-actions">
        <a class="publication-toggle" href="publications.html">ALL PUBLICATIONS</a>
      </div>`,
  });

  const publicationsHtml = renderPage({
    profile,
    publications,
    template,
    page: "publications",
    heading: "Publications",
    publicationActions: "",
  });

  await Promise.all([
    writeFile(join(projectRoot, "index.html"), `${homeHtml}\n`, "utf8"),
    writeFile(join(projectRoot, "publications.html"), `${publicationsHtml}\n`, "utf8"),
  ]);
}

await build();
