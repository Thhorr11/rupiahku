import "tsx";
const { dir } = await import("./config.ts");
const { maintain, restore } = await import("./migration.ts");
const [mode = "backup", source, target] = process.argv.slice(2);
if (mode === "restore" && source && target) {
  await restore(source, target);
  console.log("Pemulihan terverifikasi");
} else if (["backup", "simulate", "apply"].includes(mode))
  console.log(
    mode,
    "selesai. Snapshot terverifikasi",
    await maintain(dir, mode),
  );
else throw Error("Periksa argumen");
