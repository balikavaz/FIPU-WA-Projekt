import { MongoClient } from 'mongodb';
import { getSubdomains } from './get_subdomains.js';
import { getIp } from './get_ips.js';

// Funkcija kao ulaz prima domenu, dohvaća sve njezine subdomene, pronalazi njihove IP adrese klasičnim DNS prijevodom.
// Sva mapiranja sprema u MongoDB bazu podataka (kolekcija dns_mappings).
async function mapAndSaveDns(domain) {
    // Adresa lokalnog MongoDB servera i naziv baze podataka.
    // MongoDB sam podigao na zasebnom stroju kroz docker (WSL).
    // docker run -d -name we-app-mongo -p 27017:27017 mongo:latest
    const mongoUrl = 'mongodb://localhost:27017';
    const dbName = 'dns_data'; // naziv baze podataka
    const client = new MongoClient(mongoUrl);

    try {
        // Spajanje na MongoDB server i odabir baze te kolekcije.
        await client.connect();
        const db = client.db(dbName);
        const collection = db.collection('dns_mappings'); // naziv tablice

        // Dohvaćanje liste svih internetskih adresa i sortiranje abecednim redom.
        const internetAddressList = (await getSubdomains(domain)).sort();

        // Prolazak kroz svaku internetsku adresu, dohvat IP adrese i spremanje dokumenta u bazu.
        for (const internetAddress of internetAddressList) {
            try {
                const ipAddress = await getIp(internetAddress);

                // MongoDB automatski generira jedinstveni _id umjesto SQL AUTOINCREMENT id-a.
                await collection.insertOne({
                    internet_address: internetAddress,
                    ip_address: ipAddress
                });
                
                // U konzolu stižu poruke o uspješnosti izvršavanja DNS prijevoda.
                console.log(`[+]      Prevedeno: ${internetAddress} -> ${ipAddress}`);
            } catch (ipError) {
                // Ako pojedina internetska adresa nema prijevoda u IP adresu, preskačem je.
                console.warn(`[-] Nema prijevoda: ${internetAddress}`);
            }
        }

        console.log(`Obrada za domenu ${domain} je završena.`);

    } catch (error) {
        console.error('Error u MongoDB-u:', error.message);
        throw error;
    } finally {
        // Zatvaranje konekcije prema MongoDB serveru.
        await client.close();
    }
}

// Test ispravnosti.
(async () => {
    const targetDomain = 'unipu.hr';
    await mapAndSaveDns(targetDomain);
})();