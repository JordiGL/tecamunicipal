import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, DocumentStatus } from "../src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

const SOURCES = [
  {
    slug: "seu-electronica",
    name: "Seu electrònica municipal",
    baseUrl: "https://seu.municipi-exemple.cat",
  },
  {
    slug: "etauler",
    name: "Tauler d’edictes (e-TAULER)",
    baseUrl: "https://tauler.municipi-exemple.cat",
  },
  {
    slug: "perfil-contractant",
    name: "Perfil del contractant",
    baseUrl: "https://contractacio.municipi-exemple.cat",
  },
] as const;

const CATEGORIES = [
  { slug: "plens", sortOrder: 1 },
  { slug: "ordenances", sortOrder: 2 },
  { slug: "bans", sortOrder: 3 },
  { slug: "subvencions", sortOrder: 4 },
  { slug: "licitacions", sortOrder: 5 },
] as const;

// Datos ficticios de ejemplo, con metadatos neutros y sin nombres de particulares.
const DOCUMENTS = [
  {
    expedientCode: "PLE-2026/0012",
    title: "Ordre del dia del Ple ordinari de desembre de 2026",
    summary:
      "Punts principals: aprovació inicial del pressupost 2027, revisió de taxes de residus i moció sobre camins escolars segurs.",
    docType: "Ordre del dia",
    categorySlug: "plens",
    sourceSlug: "seu-electronica",
    publishedAt: new Date("2026-12-18T09:00:00+01:00"),
    officialUrl: "https://seu.municipi-exemple.cat/plens/2026-12-ordre-del-dia",
  },
  {
    expedientCode: "SUB-2026/0145",
    title: "Bases reguladores d’ajuts per a rehabilitació energètica d’habitatges",
    summary:
      "Convocatòria de concurrència competitiva per millorar l’aïllament tèrmic i plaques solars en edificis residencials.",
    docType: "Convocatòria",
    categorySlug: "subvencions",
    sourceSlug: "etauler",
    publishedAt: new Date("2026-12-16T11:30:00+01:00"),
    officialUrl: "https://tauler.municipi-exemple.cat/edictes/sub-2026-0145",
  },
  {
    expedientCode: "CTR-2026/0089",
    title: "Licitació del servei de manteniment de parcs, jardins i arbrat viari",
    summary:
      "Procediment obert simplificat amb criteris de jardineria sostenible i reg de baix consum. Durada de 2 anys prorrogables.",
    docType: "Plec de condicions",
    categorySlug: "licitacions",
    sourceSlug: "perfil-contractant",
    publishedAt: new Date("2026-12-14T10:15:00+01:00"),
    officialUrl: "https://contractacio.municipi-exemple.cat/expedients/ctr-2026-0089",
  },
  {
    expedientCode: "BAN-2026/0031",
    title: "Ban municipal sobre horaris especials de recollida de residus per Nadal",
    summary:
      "Canvis puntuals en els torns de recollida porta a porta i deixalleria municipal els dies 24, 25, 26 i 31 de desembre.",
    docType: "Ban",
    categorySlug: "bans",
    sourceSlug: "etauler",
    publishedAt: new Date("2026-12-12T08:45:00+01:00"),
    officialUrl: "https://tauler.municipi-exemple.cat/bans/ban-2026-0031",
  },
  {
    expedientCode: "ORD-2026/0019",
    title: "Modificació de l’ordenança fiscal reguladora de l’IBI i bonificacions ambientals",
    summary:
      "Text refós exposat a informació pública durant 30 dies hàbils amb noves bonificacions per a instal·lacions d’autoconsum.",
    docType: "Ordenança fiscal",
    categorySlug: "ordenances",
    sourceSlug: "seu-electronica",
    publishedAt: new Date("2026-12-09T13:00:00+01:00"),
    officialUrl: "https://seu.municipi-exemple.cat/ordenances/ord-2026-0019",
  },
  {
    expedientCode: "PLE-2026/0011",
    title: "Extracte d’acords del Ple ordinari de novembre de 2026",
    summary:
      "Resum d’acords aprovats: adhesió al conveni de biblioteca comarcal, renovació d’enllumenat LED i compte general 2025.",
    docType: "Extracte d’acords",
    categorySlug: "plens",
    sourceSlug: "seu-electronica",
    publishedAt: new Date("2026-12-03T12:00:00+01:00"),
    officialUrl: "https://seu.municipi-exemple.cat/plens/2026-11-extracte-acords",
  },
  {
    expedientCode: "SUB-2026/0132",
    title: "Convocatòria de subvencions per a entitats culturals i esportives locals 2027",
    summary:
      "Línies de suport a activitats obertes al municipi, escoles esportives i conservació del patrimoni festiu.",
    docType: "Bases i convocatòria",
    categorySlug: "subvencions",
    sourceSlug: "etauler",
    publishedAt: new Date("2026-11-28T09:30:00+01:00"),
    officialUrl: "https://tauler.municipi-exemple.cat/edictes/sub-2026-0132",
  },
  {
    expedientCode: "CTR-2026/0074",
    title: "Adjudicació de les obres de millora de voreres i accessibilitat al nucli antic",
    summary:
      "Resolució pública d’adjudicació del contracte d’obres d’eliminació de barreres arquitectòniques en quatre carrers cèntrics.",
    docType: "Adjudicació",
    categorySlug: "licitacions",
    sourceSlug: "perfil-contractant",
    publishedAt: new Date("2026-11-24T16:10:00+01:00"),
    officialUrl: "https://contractacio.municipi-exemple.cat/expedients/ctr-2026-0074",
  },
  {
    expedientCode: "BAN-2026/0028",
    title: "Avís de talls de trànsit per la Fira d’Hivern i mercat setmanal",
    summary:
      "Restriccions d’estacionament i itineraris alternatius del bus urbà entre les 7 h i les 21 h del dissabte.",
    docType: "Avís de mobilitat",
    categorySlug: "bans",
    sourceSlug: "etauler",
    publishedAt: new Date("2026-11-20T10:00:00+01:00"),
    officialUrl: "https://tauler.municipi-exemple.cat/bans/ban-2026-0028",
  },
  {
    expedientCode: "ORD-2026/0014",
    title: "Reglament d’ús dels espais cívics i sales polivalents municipals",
    summary:
      "Aprovació definitiva del reglament de reserva, horaris i cessió d’espais públics a associacions i veïnat.",
    docType: "Reglament",
    categorySlug: "ordenances",
    sourceSlug: "seu-electronica",
    publishedAt: new Date("2026-11-12T11:00:00+01:00"),
    officialUrl: "https://seu.municipi-exemple.cat/ordenances/ord-2026-0014",
  },
  {
    expedientCode: "PLE-2026/0010",
    title: "Convocatòria del Ple extraordinari sobre el pla local de sequera",
    summary:
      "Sessió monogràfica dedicada a les mesures d’estalvi d’aigua en equipaments municipals i revisió de la xarxa d’abastament.",
    docType: "Convocatòria",
    categorySlug: "plens",
    sourceSlug: "seu-electronica",
    publishedAt: new Date("2026-11-04T09:15:00+01:00"),
    officialUrl: "https://seu.municipi-exemple.cat/plens/2026-11-extraordinari-sequera",
  },
  {
    expedientCode: "SUB-2026/0118",
    title: "Ajuts de menjador escolar i activitats extraescolars curs 2026-2027",
    summary:
      "Publicació del calendari de resolució general i criteris de baremació. Sense llistats nominals en aquesta fitxa.",
    docType: "Calendari i criteris",
    categorySlug: "subvencions",
    sourceSlug: "etauler",
    publishedAt: new Date("2026-10-27T12:20:00+01:00"),
    officialUrl: "https://tauler.municipi-exemple.cat/edictes/sub-2026-0118",
  },
  {
    expedientCode: "CTR-2026/0061",
    title: "Contracte de subministrament d’energia elèctrica 100 % renovable per a edificis municipals",
    summary:
      "Licitació oberta per al subministrament d’escoles, pavelló, biblioteca i enllumenat públic durant l’exercici 2027.",
    docType: "Licitació oberta",
    categorySlug: "licitacions",
    sourceSlug: "perfil-contractant",
    publishedAt: new Date("2026-10-18T14:00:00+01:00"),
    officialUrl: "https://contractacio.municipi-exemple.cat/expedients/ctr-2026-0061",
  },
  {
    expedientCode: "ORD-2026/0008",
    title: "Ordenança municipal de convivència ciutadana i ús de la via pública",
    summary:
      "Actualització dels articles sobre terrasses, sorolls nocturns i tinença responsable d’animals de companyia.",
    docType: "Ordenança",
    categorySlug: "ordenances",
    sourceSlug: "seu-electronica",
    publishedAt: new Date("2026-10-05T10:30:00+01:00"),
    officialUrl: "https://seu.municipi-exemple.cat/ordenances/ord-2026-0008",
  },
] as const;

async function main() {
  const sourceBySlug = new Map<string, string>();
  for (const source of SOURCES) {
    const record = await prisma.source.upsert({
      where: { slug: source.slug },
      update: { name: source.name, baseUrl: source.baseUrl, active: true },
      create: source,
    });
    sourceBySlug.set(source.slug, record.id);
  }

  const categoryBySlug = new Map<string, string>();
  for (const category of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { sortOrder: category.sortOrder },
      create: category,
    });
    categoryBySlug.set(category.slug, record.id);
  }

  for (const doc of DOCUMENTS) {
    const categoryId = categoryBySlug.get(doc.categorySlug)!;
    const sourceId = sourceBySlug.get(doc.sourceSlug)!;
    await prisma.document.upsert({
      where: { expedientCode: doc.expedientCode },
      update: {
        title: doc.title,
        summary: doc.summary,
        docType: doc.docType,
        publishedAt: doc.publishedAt,
        officialUrl: doc.officialUrl,
        categoryId,
        sourceId,
        status: DocumentStatus.PUBLISHED,
      },
      create: {
        expedientCode: doc.expedientCode,
        title: doc.title,
        summary: doc.summary,
        docType: doc.docType,
        publishedAt: doc.publishedAt,
        officialUrl: doc.officialUrl,
        categoryId,
        sourceId,
        status: DocumentStatus.PUBLISHED,
      },
    });
  }

  console.log(`Seed completat: ${SOURCES.length} fonts, ${CATEGORIES.length} categories, ${DOCUMENTS.length} documents.`);
}

main()
  .catch((error) => {
    console.error("Error al seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
