import { X } from "lucide-react";
import { useState } from "react";
import { MoneyField, Modal } from "./fields.tsx";
import { suggest, type Command, type Item } from "./domain.ts";
import type { View } from "./client.ts";
type Props = {
  modal: string;
  item?: Item;
  s: View;
  error: string;
  rule: number;
  busy: boolean;
  hidden: boolean;
  money: (n: number) => string;
  form: (name: string) => void;
  save: (command: Command) => Promise<void>;
  types: Record<Item["kind"], string>;
};
export function TransactionForm({
  modal,
  item,
  s,
  error,
  rule,
  busy,
  hidden,
  money,
  form,
  save,
  types,
}: Props) {
  const [type, choose] = useState<Item["kind"]>(item?.kind || "expense"),
    [origin, from] = useState(item?.wallet || s.primary);
  const [manual, setManual] = useState(
      item?.category ? String(item.category) : undefined,
    ),
    [text, describe] = useState(item?.description ?? "");
  const catName = (id: number) => s.categories.find((c) => c.id === id)?.name;
  const modalWallet = modal === "Wallet baru",
    modalCat = modal === "Kategori baru" || modal === "Aturan kategori";
  const opts = s.wallets.map((w) => (
    <option key={w.id} value={w.id}>
      {w.name}
    </option>
  ));
  const cats = s.categories.map((c) => (
    <option key={c.id} value={c.id}>
      {c.name}
    </option>
  ));

  return (
    <Modal
      title={modal}
      close={() => {
        if (!busy) form("");
      }}
    >
      <form
        className="panel dialog"
        role="dialog"
        aria-label={modal}
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(
            Array.from(new FormData(e.currentTarget), ([k, v]) => [
              k,
              String(v),
            ]),
          ) as Record<string, string>;
          const name = f.name,
            keywords = f.keywords;
          if (modalWallet)
            return save({
              action: "wallet",
              name,
              opening: Number(f.opening.replaceAll(".", "")),
            });
          if (modalCat)
            return save(
              rule && modal === "Aturan kategori"
                ? { action: "rules", id: rule, keywords }
                : { action: "category", name, keywords },
            );
          save({
            ...(item
              ? { action: "edit" as const, id: item.id, version: item.version }
              : { action: "create" as const }),
            kind: type,
            description: f.description,
            amount: Number(f.amount.replaceAll(".", "")),
            wallet: Number(f.wallet),
            date: f.date,
            ...(type === "transfer"
              ? { to: Number(f.to) }
              : { category: Number(f.category) }),
          });
        }}
      >
        <header>
          <h2>{modal}</h2>
          <button
            disabled={busy}
            aria-label="Tutup"
            type="button"
            onClick={() => form("")}
          >
            <X />
          </button>
        </header>
        {modalWallet ? (
          <>
            <label>
              Nama wallet
              <input
                required
                maxLength={80}
                name="name"
                placeholder="Contoh: Cash"
              />
            </label>
            <label>
              Saldo awal (Rp)
              <MoneyField name="opening" value={0} hidden={hidden} />
            </label>
            {!s.wallets.length && (
              <small>
                Wallet pertama menjadi wallet utama. Ubah di menu Wallet.
              </small>
            )}
          </>
        ) : modalCat ? (
          <>
            {modal === "Kategori baru" ? (
              <label>
                Nama kategori
                <input name="name" maxLength={80} required />
              </label>
            ) : (
              <p>{catName(rule)}</p>
            )}
            <label>
              Kata kunci, pisahkan dengan koma
              <input
                name="keywords"
                maxLength={200}
                defaultValue={
                  modal === "Aturan kategori"
                    ? s.categories.find((c) => c.id === rule)?.keywords
                    : ""
                }
              />
            </label>
          </>
        ) : (
          <>
            <div className="tabs">
              {Object.entries(types).map(([k, v]) => (
                <button
                  type="button"
                  key={k}
                  disabled={!!item && k !== type}
                  className={type === k ? "active" : ""}
                  onClick={() => choose(k as Item["kind"])}
                >
                  {v}
                </button>
              ))}
            </div>
            <label>
              Deskripsi
              <input
                name="description"
                required
                maxLength={80}
                defaultValue={item?.description}
                placeholder="Contoh: Nasi goreng"
                onChange={(e) => describe(e.target.value)}
              />
            </label>
            <label>
              Nominal (Rp)
              <MoneyField name="amount" value={item?.amount} hidden={hidden} />
            </label>
            <label>
              Wallet {type === "transfer" ? "asal" : ""}
              <select
                name="wallet"
                onChange={(e) => from(+e.target.value)}
                defaultValue={item?.wallet || s.primary}
              >
                {opts}
              </select>
            </label>
            {type === "transfer" ? (
              <label>
                Wallet tujuan
                <select
                  name="to"
                  required
                  key={origin}
                  defaultValue={
                    item?.to || s.wallets.find((w) => w.id !== origin)?.id
                  }
                >
                  {opts.filter((o) => Number(o.props.value) !== origin)}
                </select>
              </label>
            ) : (
              <label>
                Kategori
                <select
                  name="category"
                  required
                  onChange={(e) => setManual(e.target.value)}
                  value={manual ?? suggest(text, s.categories)}
                >
                  <option value="">Pilih kategori</option>
                  {cats}
                </select>
              </label>
            )}
            <label>
              Tanggal
              <input
                type="date"
                name="date"
                required
                defaultValue={item?.date || s.today}
                max={s.today}
              />
            </label>
            {item && (
              <small>
                Versi {item.version} · Sebelumnya {money(item.amount)}
              </small>
            )}
          </>
        )}
        {error && (
          <>
            <strong role="alert">{error}</strong>
            <button type="button" onClick={() => location.reload()}>
              Muat ulang
            </button>
          </>
        )}
        <button disabled={busy} className="primary">
          Simpan
        </button>
        {item && (
          <button
            disabled={busy}
            className="danger"
            type="button"
            onClick={() => {
              if (
                confirm(
                  "Batalkan " +
                    item.description +
                    " sebesar " +
                    money(item.amount) +
                    " dan pulihkan saldo?",
                )
              )
                save({
                  action: "void",
                  id: item.id,
                  version: item.version,
                });
            }}
          >
            Batalkan transaksi
          </button>
        )}
      </form>
    </Modal>
  );
}
