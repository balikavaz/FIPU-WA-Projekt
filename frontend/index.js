import express from 'express';
import { getSubdomains } from '../backend/get_subdomains.js' // Import JavaScripte za dohvat poddomena.

const PORT = 3000;
const app = express();

// Da bih mogao u JSON formatu slati POST.
app.use(express.json());

// HTTP GET bez URI dijela.
app.get('/', (request, response) => {
    response.send({ message: 'Home' })
    console.log(`Log: | index.js | HTTP GET /`);
});  

// HTTP GET zahtjev za učitavanje svih mapiranja iz baze.
app.get('/domain', (request, response) => {
    response.send({ message: 'Ovoj ruti pristupate isključivo sa POST zahtjevom.'})
    console.log(`Log: | index.js | HTTP GET /domain`)
});

// HTTP POST zahtjev za upisivanje željene domene za analizu.
// Korisnik aplikacije ovdje upisuje domenu za koju želi dohvatiti sve podatke.
// Podsjetnik: async sam stavio ovdje jer moram čekati rezultat.
app.post('/domain', async (request, response) => {
    const ulaz = request.body;
    //const sadrzaj = Object.keys(ulaz);

    // 1. Provjera je li poslana domena u tijelu JSON-a'
    if (!ulaz || !ulaz.domain) {
        return response.status(400).json({ message: `Domena nije upisana ${domain}.`});
    }

    const domain = ulaz.domain.trim();

    try {
        // Pozivanje funkcije get_subdomain.js
        const subdomainsList = await getSubdomains(domain);

        return response.status(200).json({
            domain: domain,
            count: subdomainsList.length,
            addresses: subdomainsList
        });
    } catch (error) {
        // Error mehanizam u slučaju da mi SecurityTrails ne odradi dohvat ispravno.
        return response.status(500).json({ // Podsjetnik: dodao sam statu 500 jer je greška na strani servera.
            message: 'Greška prilikom dohvaćanja poddomena.', 
            error: error.message
        });
    }
});

// Otvaranje HTTP servisa na TCP portu 3000.
app.listen(PORT, (error) => {
    console.log(`Log: | index.js | HTTP servis radi na portu ${PORT}.`);
});