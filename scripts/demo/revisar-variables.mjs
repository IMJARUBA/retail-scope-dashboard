// Revisa la forma de las variables SIN mostrar sus valores. Uso: npm run demo:variables
const v = process.env;
const url = v.DATABASE_URL;
console.log("DATABASE_URL definida:", Boolean(url));
if (url) {
  console.log("  empieza con comillas:", /^["']/.test(url), "| termina con comillas:", /["']$/.test(url));
  console.log("  tiene espacios al inicio/fin:", url !== url.trim());
  try {
    const u = new URL(url.trim().replace(/^["']|["']$/g, ""));
    console.log("  protocolo:", u.protocol, "| usuario:", Boolean(u.username), "| contraseña:", Boolean(u.password), "| servidor:", Boolean(u.hostname), "| base:", Boolean(u.pathname.length > 1));
    console.log("  parámetros:", [...u.searchParams.keys()].join(", ") || "(ninguno)");
  } catch {
    console.log("  NO es una dirección válida (revisa que sea postgresql://usuario:contraseña@servidor/base)");
  }
}
console.log("OPENAI_KEY definida:", Boolean(v.OPENAI_KEY), "| OPENAI_API_KEY definida:", Boolean(v.OPENAI_API_KEY));
