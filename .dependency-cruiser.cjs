/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "solo-los-repositorios-usan-prisma",
      severity: "error",
      from: { pathNot: ["\\.repository\\.ts$", "^src/server/db\\.ts$", "^src/generated"] },
      to: { path: "(@prisma|^src/generated/prisma)" },
    },
    {
      name: "las-pantallas-no-tocan-los-repositorios",
      severity: "error",
      from: { path: "^src/(app|components)" },
      to: { path: "\\.repository\\.ts$" },
    },
    {
      name: "el-servidor-no-conoce-las-pantallas",
      severity: "error",
      from: { path: "^src/server" },
      to: { path: "^src/(app|components)" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "./tsconfig.json" },
  },
};
