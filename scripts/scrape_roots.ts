import axios from 'axios';
import * as cheerio from 'cheerio';
import iconv from 'iconv-lite';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Types matching our app's data structure
interface Hangyeol {
    generation: number;
    character: string;
}

interface Branch {
    name: string;
    description?: string;
    hangyeolTable: Hangyeol[];
}

interface Clan {
    name: string;
    branches: Branch[];
}

interface Surname {
    name: string;
    clans: Clan[];
}

const TARGET_SURNAMES = ['김', '이', '박', '최', '정'];
const BASE_URL = 'https://www.rootsinfo.co.kr/info/roots';

async function fetchPage(url: string, method: 'GET' | 'POST' = 'GET', data?: any) {
    try {
        const response = await axios({
            url,
            method,
            data,
            responseType: 'arraybuffer',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        // Try UTF-8 first
        let decoded = response.data.toString('utf-8');
        if (!decoded.includes('뿌리를 찾아서')) {
            // If it doesn't contain expected title, try EUC-KR
            decoded = iconv.decode(response.data, 'EUC-KR');
        }

        return cheerio.load(decoded);
    } catch (error) {
        console.error(`Error fetching ${url}:`, error);
        return null;
    }
}

async function scrapeSurname(surnameName: string): Promise<Surname> {
    console.log(`Scraping surname: ${surnameName}...`);
    const surname: Surname = { name: surnameName, clans: [] };

    // 1. Search for the surname
    // Try UTF-8 search first
    let body = `search=${encodeURIComponent(surnameName)}`;

    // If we suspect EUC-KR is needed (based on previous failure), we might need to switch.
    // But let's try standard URL encoding first which is UTF-8.

    let $ = await fetchPage(`${BASE_URL}/view_search.php`, 'POST', body);

    // Check if search worked
    let foundLinks = $ ? $('a[href^="view_roots.php"]').length : 0;

    if (foundLinks === 0) {
        console.log('UTF-8 search failed, trying EUC-KR...');
        const searchBuffer = iconv.encode(surnameName, 'EUC-KR');
        let encodedSearch = '';
        for (const byte of searchBuffer) {
            encodedSearch += '%' + byte.toString(16).toUpperCase().padStart(2, '0');
        }
        body = `search=${encodedSearch}`;
        $ = await fetchPage(`${BASE_URL}/view_search.php`, 'POST', body);
    }

    if (!$) {
        console.log(`Failed to search for ${surnameName}`);
        return surname;
    }

    // Debug: print title to check if page loaded correctly
    console.log('Page Title:', $('title').text());
    // Debug: print first few links
    console.log('First 5 links:', $('a').slice(0, 5).map((_, el) => $(el).attr('href')).get());

    // Extract links to clans/branches
    const clanLinks: { name: string; bid: string }[] = [];

    $('a[href^="view_roots.php"]').each((_, el) => {
        const href = $(el).attr('href');
        const text = $(el).text().trim();

        // console.log(`Checking link: ${text} -> ${href}`); // Verbose debug

        if (href && text.includes(surnameName)) {
            const bidMatch = href.match(/Bid=(\d+)/);
            if (bidMatch) {
                // Filter: Only keep clans that match the surname we are searching for
                // e.g. if searching for "김", we want "김해김씨", not "김해박씨"
                if (!text.includes(surnameName + '씨') && !text.includes(surnameName + ')')) {
                    return;
                }

                // Extract pure clan name
                // Text is like "강릉김씨(江陵金氏) - 후"
                let clanName = text.split('(')[0].trim(); // "강릉김씨"

                // Remove the surname from the end if present
                if (clanName.endsWith(surnameName + '씨')) {
                    clanName = clanName.replace(surnameName + '씨', '');
                } else if (clanName.endsWith(surnameName)) {
                    clanName = clanName.replace(surnameName, '');
                }

                clanName = clanName.trim();

                if (clanName) {
                    clanLinks.push({ name: clanName, bid: bidMatch[1] });
                }
            }
        }
    });

    // Remove duplicates based on name to ensure unique keys in UI
    const uniqueClansMap = new Map();

    // Ensure Gimhae Kim (Bid 432) is included if we are scraping '김'
    if (surnameName === '김') {
        uniqueClansMap.set('김해', { name: '김해', bid: '432' });
    }

    clanLinks.forEach(link => {
        // If we already have this clan name, skip (unless it's the forced Gimhae which we handled)
        // actually, let's just use the first one we find for other clans
        if (!uniqueClansMap.has(link.name)) {
            uniqueClansMap.set(link.name, link);
        }
    });

    const uniqueClans = Array.from(uniqueClansMap.values());

    console.log(`Found ${uniqueClans.length} unique clans for ${surnameName}`);

    // Limit to top 100 clans
    for (const clanInfo of uniqueClans.slice(0, 100)) {
        console.log(`  Scraping clan: ${clanInfo.name} (Bid: ${clanInfo.bid})...`);
        const clan: Clan = { name: clanInfo.name, branches: [] };

        // 2. Visit detail page to find Hangyeol table
        // Try page_type=1 (Origin/History) and page_type=2 (Population/Person)
        // Sometimes Hangyeol is in a separate menu or mixed in text.
        // For this MVP, we'll try to find a table that looks like a Hangyeol table in the main view.

        const $detail = await fetchPage(`${BASE_URL}/view_roots.php?Bid=${clanInfo.bid}&page_type=1&pages=1`);

        if ($detail) {
            // Find all Hangyeol tables
            const tables = $detail('.dolim_table');

            if (tables.length > 0) {
                console.log(`    Found ${tables.length} Hangyeol tables.`);

                tables.each((_, table) => {
                    const $table = $detail(table);

                    // Extract branch name from the text immediately preceding the table
                    // The structure is usually: <br> BranchName - AncestorName <table ...>
                    // We need to get the text node before the table.
                    let branchName = "Unknown Branch";

                    // Cheerio specific: get the previous sibling node (which might be text)
                    const prevNode = $table[0].prev;
                    if (prevNode && prevNode.type === 'text') {
                        const text = prevNode.data.trim();
                        // Text format: "승사랑공파 - 김지서(金之瑞)"
                        if (text.includes('-')) {
                            branchName = text.split('-')[0].trim();
                        } else {
                            branchName = text;
                        }
                    } else if (prevNode && prevNode.type === 'tag' && prevNode.name === 'br') {
                        // Sometimes there's a BR, then text, then table? 
                        // Let's try to look further back or just look at the parent's text content relative to this table.
                        // Actually, in the HTML snippet: <br> Text <table ...>
                        // So prevNode might be the Text node.
                    }

                    // Clean branch name: remove control chars like \u0007, \t, etc.
                    branchName = branchName.replace(/[\x00-\x1F\x7F-\x9F]/g, "").trim();

                    // Fallback: if branchName is empty or just whitespace, try to find it in the parent text
                    if (!branchName || branchName.length < 2) {
                        // Try to get text from previous siblings until a br or div
                        let curr = $table[0].prev;
                        while (curr) {
                            if (curr.type === 'text' && curr.data.trim().length > 1) {
                                const text = curr.data.trim();
                                if (text.includes('-')) {
                                    branchName = text.split('-')[0].trim();
                                } else {
                                    branchName = text;
                                }
                                // Clean again
                                branchName = branchName.replace(/[\x00-\x1F\x7F-\x9F]/g, "").trim();
                                break;
                            }
                            curr = curr.prev;
                        }
                    }

                    const hangyeolTable: Hangyeol[] = [];

                    $table.find('td').each((_, td) => {
                        const $td = $detail(td);
                        const genText = $td.find('.se').text().trim(); // e.g., "18世" or "18訝"
                        const charText = $td.find('div').not('.se').text().trim(); // e.g., "치(致)○"

                        if (genText && charText && charText !== '-') {
                            // Parse generation number
                            const genMatch = genText.match(/(\d+)/);
                            if (genMatch) {
                                const generation = parseInt(genMatch[1], 10);

                                // Clean character text: remove parens, circles, etc.
                                // "치(致)○" -> "치"
                                // Sometimes it's "○석(錫)" -> "석"
                                // We want the Hangyeol character (Korean char).
                                // Usually it's the one outside parens, or the one that is NOT a circle.

                                let character = charText.replace(/○/g, '').replace(/\(.*\)/, '').trim();

                                // If empty (e.g. only had parens and circle?), try to extract from parens if needed, 
                                // but usually the Hangyeol char is outside.
                                // Wait, "치(致)○" -> "치". "○석(錫)" -> "석".
                                // Regex `[가-힣]` might be better.

                                const hangyeolCharMatch = character.match(/[가-힣]/);
                                if (hangyeolCharMatch) {
                                    character = hangyeolCharMatch[0];
                                    hangyeolTable.push({ generation, character });
                                }
                            }
                        }
                    });

                    if (hangyeolTable.length > 0) {
                        clan.branches.push({
                            name: branchName,
                            hangyeolTable
                        });
                    }
                });
            }
        }

        // If we found branches with data, we don't need the default "대표파" unless it's empty
        if (clan.branches.length === 0) {
            clan.branches.push({
                name: "대표파",
                hangyeolTable: []
            });
        } else {
            // Filter out the dummy "대표파" if we added it before (Wait, I removed the push logic above)
            // I should ensure I don't add duplicates or empty ones.
        }
        surname.clans.push(clan);
    }

    return surname;
}

async function main() {
    const allSurnames: Surname[] = [];

    for (const name of TARGET_SURNAMES) {
        const surnameData = await scrapeSurname(name);
        allSurnames.push(surnameData);
    }

    const outputPath = path.join(__dirname, '../src/data/genealogy_real.ts');
    const fileContent = `import { Surname } from '@/types/genealogy';\n\nexport const genealogyRealData: Surname[] = ${JSON.stringify(allSurnames, null, 2)};`;

    await fs.writeFile(outputPath, fileContent, 'utf-8');
    console.log(`Saved scraped data to ${outputPath}`);
}

main();
