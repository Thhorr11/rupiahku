// Never include a raw driver error, URL, query, host, or credentials in output.
export function databaseDiagnostic(error: unknown): string {
  const seen = new Set<unknown>();
  function identify(value: unknown): string | undefined {
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    const { code, message, cause, errors } = value as Record<string, unknown>;
    const text = typeof message === "string" ? message : "";
    if (/tenant or user not found|tenant not found/i.test(text))
      return "POOLER_PROJECT — Salin ulang host dan pengguna Transaction pooler dari Connect proyek yang sama.";
    if (
      code === "28P01" ||
      /password authentication failed|invalid password|wrong password/i.test(
        text,
      )
    )
      return "DB_PASSWORD — Periksa password database di DATABASE_URL dan pengodean persen karakter khusus.";
    if (/too many authentication failures|circuit breaker/i.test(text))
      return "POOLER_LIMIT — Hentikan percobaan berulang. Periksa konfigurasi lalu tunggu sebelum mencoba lagi.";
    if (
      /max client connections|too many clients/i.test(text) ||
      code === "53300"
    )
      return "POOLER_BUSY — Batas koneksi tercapai. Periksa penggunaan pooler di dashboard.";
    switch (code) {
      case "ENOTFOUND":
      case "EAI_AGAIN":
        return "DNS — Host pooler tidak dapat ditemukan. Cocokkan host dengan Connect dan periksa DNS.";
      case "ECONNREFUSED":
      case "EHOSTUNREACH":
      case "ENETUNREACH":
      case "EACCES":
        return "NETWORK — Koneksi ke port 6543 ditolak atau tidak terjangkau. Periksa akses jaringan.";
      case "ETIMEDOUT":
      case "CONNECT_TIMEOUT":
        return "TIMEOUT — Koneksi tidak selesai tepat waktu. Periksa status proyek dan coba jaringan lain.";
      case "ECONNRESET":
      case "CONNECTION_CLOSED":
      case "EPIPE":
        return "DISCONNECTED — Sambungan diputus. Periksa status pooler dan jaringan.";
      case "ERR_TLS_CERT_ALTNAME_INVALID":
        return "TLS_HOST — Nama sertifikat tidak cocok. Periksa host dari Connect.";
      case "SELF_SIGNED_CERT_IN_CHAIN":
      case "DEPTH_ZERO_SELF_SIGNED_CERT":
      case "UNABLE_TO_VERIFY_LEAF_SIGNATURE":
      case "UNABLE_TO_GET_ISSUER_CERT_LOCALLY":
      case "UNABLE_TO_GET_ISSUER_CERT":
      case "CERT_UNTRUSTED":
        return "TLS_CA — Rantai sertifikat tidak dipercaya. Periksa sertifikat CA dan jaringan. Pertahankan verifikasi TLS.";
      case "CERT_HAS_EXPIRED":
      case "CERT_NOT_YET_VALID":
        return "TLS_DATE — Periksa jam Windows dan masa berlaku sertifikat.";
      case "28000":
      case "42501":
        return "DB_ACCESS — Akses PostgreSQL ditolak. Periksa peran database dan pembatasan jaringan.";
      case "42P01":
      case "3F000":
        return "DB_SCHEMA — Tabel, view, atau skema tujuan tidak ditemukan.";
    }
    for (const child of [cause, ...(Array.isArray(errors) ? errors : [])]) {
      const result = identify(child);
      if (result) return result;
    }
    if (
      typeof code === "string" &&
      /^(08|22|25|42|53|57|XX)[A-Z0-9]{3}$/.test(code)
    )
      return "SQLSTATE " + code + " — PostgreSQL mengembalikan kesalahan.";
  }
  return identify(error) ?? "DB_UNKNOWN — Penyebab belum teridentifikasi.";
}
