import "./shims";
import Database from "better-sqlite3";
import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, describe, it, expect, beforeEach } from "vitest";
import { initializePortfolioSchema } from "../server/db/portfolioSchema.js";
import { PortfolioRepository } from "../server/services/portfolioRepository.js";
import {
  parseAccountsFromOutput,
  parseCsvText,
  extractCsvFromOutput,
  saveBoursoCredentials,
  getBoursoSavedCredentials,
  deleteBoursoCredentials,
  getBoursoStatus,
  migrateLegacyBoursoCredentials,
  sanitizeBoursoConnectorMetadata,
  extractJsonFromOutput,
  syncBoursoSidecar,
  BOURSO_PROVIDER,
} from "../server/services/boursoSidecarService.js";
import { encryptJson } from "../server/lib/secrets.js";
import {
  convertBoursoSymbolToYahoo,
  MarketDataService,
} from "../server/services/marketData.js";

describe("BoursoBank Sidecar Service", () => {
  let db: any;
  let repo: any;

  beforeEach(() => {
    db = new Database(":memory:");
    initializePortfolioSchema(db);
    repo = new PortfolioRepository(db);
  });

  it("parseAccountsFromOutput extrait correctement les comptes Banking, Saving et Trading (PEA, CTO)", () => {
    const sampleOutput = `
Account {
    id: "acc_courant_123",
    name: "Compte de Chèques",
    balance: 1420.50,
    bank_name: "BoursoBank",
    kind: Banking,
}
Account {
    id: "acc_livreta_456",
    name: "Livret A",
    balance: 12000.00,
    bank_name: "BoursoBank",
    kind: Saving,
}
Account {
    id: "acc_pea_789",
    name: "PEA Titres",
    balance: 34500.80,
    bank_name: "BoursoBank",
    kind: Trading,
}
`;
    const accounts = parseAccountsFromOutput(sampleOutput);
    expect(accounts).toHaveLength(3);

    expect(accounts[0]).toEqual({
      id: "acc_courant_123",
      name: "Compte de Chèques",
      balance: 1420.50,
      bankName: "BoursoBank",
      kind: "Banking",
    });

    expect(accounts[1]).toEqual({
      id: "acc_livreta_456",
      name: "Livret A",
      balance: 12000.00,
      bankName: "BoursoBank",
      kind: "Saving",
    });

    expect(accounts[2]).toEqual({
      id: "acc_pea_789",
      name: "PEA Titres",
      balance: 34500.80,
      bankName: "BoursoBank",
      kind: "Trading",
    });
  });

  it("parseAccountsFromOutput convertit les soldes réels en centimes de bourso-cli (isize) en euros et décode les entités HTML", () => {
    const rawCliOutput = `
Account {
    id: "acc_1",
    name: "BoursoBank",
    balance: 494628,
    bank_name: "BoursoBank",
    kind: Banking,
}
Account {
    id: "acc_2",
    name: "PEA DUJARDIN",
    balance: 71706,
    bank_name: "BoursoBank",
    kind: Trading,
}
Account {
    id: "acc_3",
    name: "Plan d&#039;Épargne Entreprise",
    balance: 1133082,
    bank_name: "BoursoBank",
    kind: Trading,
}
`;
    const accounts = parseAccountsFromOutput(rawCliOutput);
    expect(accounts).toHaveLength(3);

    expect(accounts[0].name).toBe("BoursoBank");
    expect(accounts[0].balance).toBe(4946.28);

    expect(accounts[1].name).toBe("PEA DUJARDIN");
    expect(accounts[1].balance).toBe(717.06);

    expect(accounts[2].name).toBe("Plan d'Épargne Entreprise");
    expect(accounts[2].balance).toBe(11330.82);
  });

  it("parseCsvText découpe proprement les en-têtes et les lignes", () => {
    const csv = `date;label;amount;currency;category
2026-10-15;Supermarché Carrefour;-45.20;EUR;Alimentation
2026-10-16;Salaire Entreprise;2500.00;EUR;Revenu`;

    const parsed = parseCsvText(csv);
    expect(parsed.headers).toEqual(["date", "label", "amount", "currency", "category"]);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0].label).toBe("Supermarché Carrefour");
    expect(parsed.rows[0].amount).toBe("-45.20");
    expect(parsed.rows[1].amount).toBe("2500.00");
  });

  it("extractCsvFromOutput isole le bloc CSV d'une sortie brute CLI", () => {
    const rawCliOutput = `
[INFO] Welcome to BoursoBank CLI
[INFO] Fetching transactions...
date,date_op,label,amount,currency
2026-10-01,2026-10-01,Restaurant,-32.50,EUR
2026-10-02,2026-10-02,Transport,-4.20,EUR
`;
    const extracted = extractCsvFromOutput(rawCliOutput, "date,");
    expect(extracted.startsWith("date,date_op,label,amount,currency")).toBe(true);
    const parsed = parseCsvText(extracted);
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0].label).toBe("Restaurant");
  });

  it("sauvegarde, relit et supprime les identifiants chiffrés BoursoBank par profil", () => {
    saveBoursoCredentials(repo, "Romain", {
      customerId: "user_bourso_123",
      password: "SuperSecretPassword!",
    });

    const status = getBoursoStatus(repo, "Romain");
    expect(status.configured).toBe(true);
    expect(status).not.toHaveProperty("customerId");

    const creds = getBoursoSavedCredentials(repo, "Romain");
    expect(creds).toEqual({
      customerId: "user_bourso_123",
      password: "SuperSecretPassword!",
    });

    // Les identifiants d'un profil ne sont jamais visibles par l'autre.
    expect(getBoursoSavedCredentials(repo, "Sophie")).toBe(null);
    expect(getBoursoStatus(repo, "Sophie").configured).toBe(false);

    deleteBoursoCredentials(repo, "Romain");
    const postStatus = getBoursoStatus(repo, "Romain");
    expect(postStatus.configured).toBe(false);
    expect(postStatus).not.toHaveProperty("customerId");
    expect(getBoursoSavedCredentials(repo, "Romain")).toBe(null);
  });

  it("migre les identifiants BoursoBank globaux vers le propriétaire unique", () => {
    repo.createConnector("Romain", {
      provider: BOURSO_PROVIDER,
      label: "BoursoBank (Sidecar)",
      status: "active",
      aspspName: "BoursoBank",
      aspspCountry: "FR",
    });
    repo.saveEncryptedIntegration(
      BOURSO_PROVIDER,
      encryptJson({
        customerId: "legacy_customer",
        password: "legacy_password",
      }),
    );

    expect(migrateLegacyBoursoCredentials(db)).toBe(1);
    expect(getBoursoSavedCredentials(repo, "Romain")).toEqual({
      customerId: "legacy_customer",
      password: "legacy_password",
    });
    expect(getBoursoSavedCredentials(repo, "Sophie")).toBe(null);
    expect(repo.getEncryptedIntegration(BOURSO_PROVIDER)).toBeUndefined();
  });

  it("retire les identifiants en clair des métadonnées de connexion", () => {
    const connection = repo.createConnector("Romain", {
      provider: BOURSO_PROVIDER,
      label: "BoursoBank (Sidecar)",
      status: "active",
      aspspName: "BoursoBank",
      aspspCountry: "FR",
      metadata: {
        type: "sidecar",
        customerId: "metadata_customer",
        password: "metadata_password",
      },
    });

    expect(sanitizeBoursoConnectorMetadata(db)).toBe(1);
    const updated = repo.getConnector(connection.id, "Romain");
    expect(updated.metadata).not.toHaveProperty("customerId");
    expect(updated.metadata).not.toHaveProperty("password");
    expect(updated.metadata.type).toBe("sidecar");
    expect(getBoursoSavedCredentials(repo, "Romain")).toEqual({
      customerId: "metadata_customer",
      password: "metadata_password",
    });
    expect(sanitizeBoursoConnectorMetadata(db)).toBe(0);
  });

  it("gère l'insertion d'un compte Bourso sidecar dans le portfolio repository", () => {
    const conn = repo.createConnector("Romain", {
      provider: BOURSO_PROVIDER,
      label: "BoursoBank (Sidecar)",
      status: "active",
      aspspName: "BoursoBank",
      aspspCountry: "FR",
    });

    const account = repo.upsertSyncedAccount("Romain", {
      provider: BOURSO_PROVIDER,
      externalId: "bourso-pea-1",
      connectionId: conn.id,
      name: "PEA Boursorama",
      type: "PEA",
      currency: "EUR",
      balance: 15420.75,
      cashBalance: 120.75,
    });

    expect(account.id).toBeDefined();
    expect(account.provider).toBe("bourso-sidecar");
    expect(account.type).toBe("PEA");
    expect(account.balance).toBe(15420.75);

    // Ajout d'une holding sur ce PEA
    repo.upsertHolding("Romain", account.id, {
      isin: "FR0011869353",
      ticker: "CW8",
      name: "Amundi MSCI World",
      quantity: 30,
      costBasis: 12000,
      price: 510,
      value: 15300,
      assetClass: "EQUITY",
    });

    const holdings = repo.listHoldings(account.id, "Romain");
    expect(holdings).toHaveLength(1);
    expect(holdings[0].ticker).toBe("CW8");
    expect(holdings[0].price).toBe(510);
    expect(holdings[0].quantity).toBe(30);
    expect((holdings[0].price ?? 0) * holdings[0].quantity).toBe(15300);

    // Ajout de transactions
    const insertedCount = repo.insertTransactions("Romain", account.id, BOURSO_PROVIDER, [
      {
        externalId: "tx_12345",
        dedupKey: "bourso:tx_12345",
        date: "2026-10-20",
        amount: -510,
        currency: "EUR",
        label: "Achat 1 CW8",
      },
    ]);

    expect(insertedCount).toBe(1);
    const txs = repo.listTransactions(account.id, "Romain");
    expect(txs).toHaveLength(1);
    expect(txs[0].externalId).toBe("tx_12345");
  });

  it("valorise un compte d'investissement avec son cash réel, même sans position", () => {
    const account = repo.upsertSyncedAccount("Romain", {
      provider: BOURSO_PROVIDER,
      externalId: "bourso-pea-sans-position",
      name: "PEA sans position",
      type: "PEA",
      currency: "EUR",
      balance: 200,
      cashBalance: 100,
    });

    expect(repo.getOverview("Romain").byType.PEA).toBe(100);

    repo.upsertHolding("Romain", account.id, {
      ticker: "CW8.PA",
      name: "Amundi MSCI World",
      quantity: 1,
      price: 50,
    });

    expect(repo.getOverview("Romain").byType.PEA).toBe(150);
  });

  it("convertBoursoSymbolToYahoo convertit fidèlement les codes Boursorama en tickers Yahoo Finance", () => {
    expect(convertBoursoSymbolToYahoo("1rPMC")).toBe("MC.PA");
    expect(convertBoursoSymbolToYahoo("1rTPE500")).toBe("PE500.PA");
    expect(convertBoursoSymbolToYahoo("1rTCW8")).toBe("CW8.PA");
    expect(convertBoursoSymbolToYahoo("1rPAIR")).toBe("AIR.PA");
    expect(convertBoursoSymbolToYahoo("1rPTTE")).toBe("TTE.PA");
    expect(convertBoursoSymbolToYahoo("1rSAN")).toBe("SAN.PA");
    expect(convertBoursoSymbolToYahoo("2rINGA")).toBe("INGA.AS");
    expect(convertBoursoSymbolToYahoo("AAPL")).toBe("AAPL");
    expect(convertBoursoSymbolToYahoo(null)).toBe(null);
  });

  it("MarketDataService.refreshHoldings ignore les comptes CRYPTO et supporte le filtrage accountId", async () => {
    // 1 compte PEA
    const pea = repo.upsertSyncedAccount("Romain", {
      provider: "bourso-sidecar",
      externalId: "pea-test",
      name: "PEA Test",
      type: "PEA",
      currency: "EUR",
      balance: 1000,
    });
    // 1 compte CRYPTO
    const crypto = repo.upsertSyncedAccount("Romain", {
      provider: "manual",
      externalId: "crypto-test",
      name: "Metamask",
      type: "CRYPTO",
      currency: "EUR",
      balance: 500,
    });

    // Positions sur PEA et CRYPTO
    repo.upsertHolding("Romain", pea.id, {
      ticker: "1rPMC", // symbole Bourso résiduel
      name: "LVMH",
      quantity: 1,
      price: 350,
    });
    repo.upsertHolding("Romain", crypto.id, {
      ticker: "ETH",
      name: "Ethereum",
      quantity: 1,
      price: 2500,
    });

    const market = new MarketDataService({ repository: repo });
    // Mock getQuotes pour simuler les réponses Yahoo
    market.getQuotes = async (tickers: string[]) => {
      return tickers.map((t) => ({
        ticker: t,
        price: t === "MC.PA" ? 385 : 100,
        currency: "EUR",
        fetchedAt: new Date().toISOString(),
        nativePrice: 385,
        fxRate: 1,
        source: "mock",
      }));
    };

    const res = await market.refreshHoldings("Romain");
    expect(res.updated).toBe(1); // Seul MC.PA a été mis à jour, PAS ETH !
    expect(res.failed).toHaveLength(0);

    // Vérifier que la holding du PEA a été convertie en MC.PA
    const peaHoldings = repo.listHoldings(pea.id, "Romain");
    expect(peaHoldings[0].ticker).toBe("MC.PA");
    expect(peaHoldings[0].price).toBe(385);

    // Vérifier que la holding crypto n'a pas été écrasée par Yahoo
    const cryptoHoldings = repo.listHoldings(crypto.id, "Romain");
    expect(cryptoHoldings[0].price).toBe(2500);
  });

  describe("synchronisation avec le cash réel de Bourso", () => {
    const USER = "TestBoursoCash";
    let tempDir: string;
    let cliPath: string;

    const fakeCli = `#!/usr/bin/env node
const args = process.argv.slice(2);
const command = args[0];

if (command === "accounts") {
  console.log(\`
Account {
    id: "acc_banking",
    name: "Compte courant",
    balance: 2500.00,
    bank_name: "BoursoBank",
    kind: Banking,
}
Account {
    id: "acc_pea",
    name: "PEA",
    balance: 15000.00,
    bank_name: "BoursoBank",
    kind: Trading,
}
\`);
  process.exit(0);
}

if (command === "summary") {
  const mode = process.env.BOURSO_FAKE_SUMMARY_MODE || "initial";
  if (mode === "error") {
    console.error("résumé indisponible");
    process.exit(1);
  }
  const sold = mode === "sold";
  if (mode === "missing-positions") {
    console.log(JSON.stringify({
      schema: "bourso-sidecar/trading-summary/v1",
      accountId: "acc_pea",
      name: "PEA",
      currency: "EUR",
      balance: 15420.75,
      cash: 120.75,
      valuation: 15300,
      total: 15420.75
    }));
    process.exit(0);
  }
  const positions = sold
    ? []
    : [{
        symbol: "1rTCW8",
        label: "AMUNDI ETF",
        permalink: "",
        quantity: { value: 30, decimals: 0, currency: "EUR" },
        buyingPrice: { value: 400, decimals: 2, currency: "EUR" },
        amount: { value: 15300, decimals: 2, currency: "EUR" },
        last: { value: 510, decimals: 2, currency: "EUR" },
        var: { value: 0, decimals: 2, currency: "EUR" },
        gainLoss: { value: 3300, decimals: 2, currency: "EUR" },
        gainLossPercent: { value: 27.5, decimals: 2, currency: "EUR" },
        lastMovementDate: "2026-01-01"
      }];
  console.log(JSON.stringify({
    schema: "bourso-sidecar/trading-summary/v1",
    accountId: "acc_pea",
    name: "PEA",
    currency: "EUR",
    balance: 15420.75,
    cash: sold ? 15420.75 : 120.75,
    valuation: sold ? 0 : 15300,
    total: 15420.75,
    positions
  }));
  process.exit(0);
}

if (command === "transactions") {
  console.log("date,date_op,label,amount,currency,category,reference,balance");
  console.log("2026-10-01,2026-10-01,Test,-10.00,EUR,Test,ref1,2490.00");
  process.exit(0);
}

console.error("commande inconnue: " + command);
process.exit(2);
`;

    const sync = () =>
      syncBoursoSidecar({
        repository: repo,
        userId: USER,
        customerId: "customer",
        password: "password",
        pages: 1,
      });

    beforeEach(() => {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "bourso-fake-"));
      cliPath = path.join(tempDir, "bourso-cli");
      fs.writeFileSync(cliPath, fakeCli, { mode: 0o755 });
      fs.chmodSync(cliPath, 0o755);
      process.env.BOURSO_CLI_PATH = cliPath;
      process.env.BOURSO_FAKE_SUMMARY_MODE = "initial";
    });

    afterEach(() => {
      delete process.env.BOURSO_CLI_PATH;
      delete process.env.BOURSO_FAKE_SUMMARY_MODE;
      fs.rmSync(tempDir, { recursive: true, force: true });
    });

    it("extrait le JSON utile d'une sortie de logs", () => {
      const output = `INFO bourso_cli > login\n{"cash":120.75,"positions":[]}\n`;
      expect(extractJsonFromOutput(output)).toEqual({
        cash: 120.75,
        positions: [],
      });
    });

    it("importe le cash réel et supprime les positions vendues", async () => {
      const first = await sync();
      expect(first.errors).toEqual([]);
      expect(first.holdingsSynced).toBe(1);

      const pea = repo
        .listAccounts(USER)
        .find((account: any) => account.type === "PEA");
      expect(pea.balance).toBe(15420.75);
      expect(pea.cashBalance).toBe(120.75);
      expect(repo.listHoldings(pea.id, USER)).toHaveLength(1);

      process.env.BOURSO_FAKE_SUMMARY_MODE = "sold";
      const second = await sync();
      expect(second.errors).toEqual([]);

      const updated = repo.getAccount(pea.id, USER);
      expect(updated.balance).toBe(15420.75);
      expect(updated.cashBalance).toBe(15420.75);
      expect(repo.listHoldings(pea.id, USER)).toHaveLength(0);
    });

    it("ne supprime aucune position si la section positions est absente", async () => {
      await sync();

      process.env.BOURSO_FAKE_SUMMARY_MODE = "missing-positions";
      const result = await sync();

      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toMatchObject({
        accountId: "acc_pea",
        step: "positions",
      });

      const pea = repo
        .listAccounts(USER)
        .find((account: any) => account.type === "PEA");
      expect(pea.balance).toBe(15420.75);
      expect(pea.cashBalance).toBe(120.75);
      expect(repo.listHoldings(pea.id, USER)).toHaveLength(1);

      const run = db
        .prepare("SELECT status FROM sync_runs ORDER BY rowid DESC LIMIT 1")
        .get();
      expect(run.status).toBe("partial");
    });

    it("conserve le cash et signale une erreur si le résumé échoue", async () => {
      await sync();

      process.env.BOURSO_FAKE_SUMMARY_MODE = "error";
      const result = await sync();

      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toMatchObject({
        accountId: "acc_pea",
        step: "positions",
      });

      const pea = repo
        .listAccounts(USER)
        .find((account: any) => account.type === "PEA");
      expect(pea.cashBalance).toBe(120.75);
      expect(repo.listHoldings(pea.id, USER)).toHaveLength(1);

      const run = db
        .prepare("SELECT status FROM sync_runs ORDER BY rowid DESC LIMIT 1")
        .get();
      expect(run.status).toBe("partial");
    });
  });
});
