import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';
import { getSubdomains } from './get_subdomains.js';
import { getIp } from './get_ips.js';

// Definiranje __dirname za ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ulaz: domena, dohvaća sve njezine subdomene, pronalazi njihove IP adrese
// te sve parove sprema u lokalnu SQLite bazu podataka (tablica dns_mappings).
async function mapAndSaveDns(domain) {
    // Otvaranje (ili kreiranje) SQLite baze podataka u istoj mapi.
    const dbPath = path.join(__dirname, 'dns_to_ip_mapping.db');
    const db = new DatabaseSync(dbPath);

    try {
        // SQL naredba za kreiranje odgovarajuće tablice.
        db.exec(`
            CREATE TABLE IF NOT EXISTS dns_mappings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                internet_address TEXT NOT NULL,
                ip_address TEXT NOT NULL
            )
        `);

        // Spremanje svih internetskih adresa (subdomena + glavna domena).
        const tempInternetAddressList = await getSubdomains(domain);

        const internetAddressList = tempInternetAddressList.toSorted();

        // SQL naredba za upis podataka u tablicu.
        const insertStmt = db.prepare(`
            INSERT INTO dns_mappings (internet_address, ip_address)
            VALUES (?, ?)
        `);

        // Prijeevod svake internetske adrese, dohvat IP adrese i spremanje u bazu.
        for (const internetAddress of internetAddressList) {
            try {
                const ipAddress = await getIp(internetAddress);
                insertStmt.run(internetAddress, ipAddress);
                console.log(`Spremljeno: ${internetAddress} -> ${ipAddress}`);
            } catch (ipError) {
                // Ako pojedina subdomena nema aktivan DNS zapis, preskačemo je da ne prekine cijelu petlju.
                console.warn(`Preskočeno (nema IP): ${internetAddress}`);
            }
        }

        console.log(`Obrada za domenu ${domain} je završena.`);

    } catch (error) {
        console.error('Greška prilikom obrade i spremanja DNS zapisa:', error.message);
        throw error;
    } finally {
        // Zatvaranje konekcije prema bazi podataka.
        db.close();
    }
}

// Test ispravnosti.
(async () => {
    const targetDomain = 'unipu.hr';
    await mapAndSaveDns(targetDomain);
})();