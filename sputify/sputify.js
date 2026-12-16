/* ==========================================================
   SPUTIFY — reproductor real con Spotify Web Playback SDK
   OAuth Authorization Code + PKCE (sin Client Secret).
   El sitio no descarga ni aloja música: Spotify transmite
   las canciones al reproductor web de la cuenta Premium.
========================================================== */
'use strict';

const SPOTIFY_CLIENT_ID = '3d959bcc6e6b48a1a7f7b89aa0510683';
// Usa la dirección de la página actual: funciona en Live Server y en GitHub Pages.
// Ambas direcciones tienen que estar cargadas en el Spotify Developer Dashboard.
const SPOTIFY_REDIRECT_URI = window.location.origin + window.location.pathname;
const SPOTIFY_SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state'
].join(' ');
const TOKEN_STORAGE_KEY = 'sputify-spotify-session';
const VERIFIER_STORAGE_KEY = 'sputify-pkce-verifier';
const STATE_STORAGE_KEY = 'sputify-oauth-state';
const PENDING_TRACK_KEY = 'sputify-pending-track';

const tracks = [
  { id: 1, title: "Lose Yourself", artist: "Eminem", album: "8 Mile Soundtrack", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 2, title: "Without Me", artist: "Eminem", album: "The Eminem Show", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E" },
  { id: 3, title: "Mockingbird", artist: "Eminem", album: "Encore", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "E" },
  { id: 4, title: "'Till I Collapse", artist: "Eminem, Nate Dogg", album: "The Eminem Show", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 5, title: "Houdini", artist: "Eminem", album: "The Death of Slim Shady", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "E" },
  { id: 6, title: "Godzilla", artist: "Eminem, Juice WRLD", album: "Music to Be Murdered By", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E" },
  { id: 7, title: "The Real Slim Shady", artist: "Eminem", album: "The Marshall Mathers LP", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 8, title: "Rap God", artist: "Eminem", album: "The Marshall Mathers LP 2", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "E" },
  { id: 9, title: "Not Afraid", artist: "Eminem", album: "Recovery", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "E" },
  { id: 10, title: "Stan", artist: "Eminem, Dido", album: "The Marshall Mathers LP", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E" },
  { id: 11, title: "Love The Way You Lie", artist: "Eminem, Rihanna", album: "Recovery", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 12, title: "Superman", artist: "Eminem", album: "The Eminem Show", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "E" },
  { id: 13, title: "When I’m Gone", artist: "Eminem", album: "Curtain Call", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "E" },
  { id: 14, title: "Business", artist: "Eminem", album: "The Eminem Show", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E" },
  { id: 15, title: "The Monster", artist: "Eminem, Rihanna", album: "The Marshall Mathers LP 2", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E" },
  { id: 16, title: "In Da Club", artist: "50 Cent", album: "Get Rich or Die Tryin’", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "50" },
  { id: 17, title: "Many Men (Wish Death)", artist: "50 Cent", album: "Get Rich or Die Tryin’", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "50" },
  { id: 18, title: "In the End", artist: "Linkin Park", album: "Hybrid Theory", genre: "rock", genreLabel: "Rock", cover: "cover-teal", symbol: "LP" },
  { id: 19, title: "Numb", artist: "Linkin Park", album: "Meteora", genre: "rock", genreLabel: "Rock", cover: "cover-pink", symbol: "LP" },
  { id: 20, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", genre: "pop", genreLabel: "Pop", cover: "cover-pink", symbol: "✦" },
  { id: 21, title: "Levitating", artist: "Dua Lipa", album: "Future Nostalgia", genre: "pop", genreLabel: "Pop", cover: "cover-sage", symbol: "☼" },
  { id: 22, title: "Los del Espacio", artist: "LIT killah, Duki, Emilia, Tiago PZK, María Becerra", album: "Los del Espacio", genre: "latin", genreLabel: "Latino / Español", cover: "cover-pink", symbol: "AR" },
  { id: 23, title: "Además de Mí (Remix)", artist: "Rusherking, KHEA, Duki, María Becerra", album: "Además de Mí", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "AR" },
  { id: 24, title: "Givenchy", artist: "Duki", album: "Antes de Ameri", genre: "latin", genreLabel: "Latino / Español", cover: "cover-teal", symbol: "D" },
  { id: 25, title: "La Morocha", artist: "Luck Ra, BM", album: "La Morocha", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "AR" },
  { id: 26, title: "Un Finde", artist: "Ke Personajes, FMK, Big One", album: "Un Finde", genre: "latin", genreLabel: "Latino / Español", cover: "cover-taupe", symbol: "AR" },
  { id: 27, title: "BZRP Music Sessions, Vol. 52", artist: "Bizarrap, Quevedo", album: "BZRP Music Sessions", genre: "latin", genreLabel: "Latino / Español", cover: "cover-teal", symbol: "BZ" },
  { id: 28, title: "Hawái", artist: "Maluma", album: "PAPI JUANCHO", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "M" },
  { id: 29, title: "Tusa", artist: "KAROL G, Nicki Minaj", album: "KG0516", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "KG" },
  { id: 30, title: "Provenza", artist: "KAROL G", album: "MAÑANA SERÁ BONITO", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "KG" },
  { id: 31, title: "QLONA", artist: "KAROL G, Peso Pluma", album: "MAÑANA SERÁ BONITO", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "KG" },
  { id: 32, title: "Me Porto Bonito", artist: "Bad Bunny, Chencho Corleone", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "BB" },
  { id: 33, title: "Tití Me Preguntó", artist: "Bad Bunny", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-taupe", symbol: "BB" },
  { id: 34, title: "Moscow Mule", artist: "Bad Bunny", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "BB" },
  { id: 35, title: "LA CANCIÓN", artist: "J Balvin, Bad Bunny", album: "OASIS", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "JB" },
  { id: 36, title: "DÁKITI", artist: "Bad Bunny, Jhayco", album: "EL ÚLTIMO TOUR DEL MUNDO", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "BB" },
  { id: 37, title: "Classy 101", artist: "Feid, Young Miko", album: "MOR, No Le Temas a La Oscuridad", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "F" },
  { id: 38, title: "LALA", artist: "Myke Towers", album: "LA VIDA ES UNA", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-taupe", symbol: "MT" },
  { id: 39, title: "Todo de Ti", artist: "Rauw Alejandro", album: "VICE VERSA", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "R" },
  { id: 40, title: "Desesperados", artist: "Rauw Alejandro, Chencho Corleone", album: "VICE VERSA", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "R" },
  { id: 41, title: "Con Calma", artist: "Daddy Yankee, Snow", album: "Con Calma", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "DY" },
  { id: 42, title: "Gasolina", artist: "Daddy Yankee", album: "Barrio Fino", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "DY" },
  { id: 43, title: "Danza Kuduro", artist: "Don Omar, Lucenzo", album: "Meet the Orphans", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-taupe", symbol: "DO" },
  { id: 44, title: "La Bachata", artist: "Manuel Turizo", album: "2000", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "MT" },
  { id: 45, title: "Despacito", artist: "Luis Fonsi, Daddy Yankee", album: "VIDA", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "LF" },
  { id: 46, title: "Fuel", artist: "Eminem, JID", album: "The Death of Slim Shady (Coup de Grâce)", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "E", spotifyId: "5In8B6Om5OKrhwBMB4tXSi" },
  { id: 47, title: "Temporary", artist: "Eminem, Skylar Grey", album: "The Death of Slim Shady (Coup de Grâce)", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "E", spotifyId: "6uMGHQvhZq8YyT4kdnG1L3" },
  { id: 48, title: "Lucifer", artist: "Eminem, Sly Pyper", album: "The Death of Slim Shady (Coup de Grâce)", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "E", spotifyId: "7rmwxGeUylxyZtMielQEhu" },
  { id: 49, title: "Habits", artist: "Eminem, White Gold", album: "The Death of Slim Shady (Coup de Grâce)", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "E", spotifyId: "7I3RalBqE7ZE0RSxgGlGlm" },
  { id: 50, title: "Goteo", artist: "Duki", album: "Súper Sangre Joven", genre: "latin", genreLabel: "Latino / Español", cover: "cover-teal", symbol: "D", spotifyId: "1EoEU4HY57qaITp06TkC6B" },
  { id: 51, title: "Rockstar", artist: "Duki", album: "Freestyle", genre: "latin", genreLabel: "Latino / Español", cover: "cover-pink", symbol: "D", spotifyId: "795q7zLS5A0xgxGOdosEej" },
  { id: 52, title: "REAL GANGSTA LOVE", artist: "Trueno", album: "EL ÚLTIMO BAILE", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "T", spotifyId: "1pymWRCuZfCd0zdiBJo0Hj" },
  { id: 53, title: "Wapo Traketero", artist: "Nicki Nicole", album: "Wapo Traketero", genre: "latin", genreLabel: "Latino / Español", cover: "cover-taupe", symbol: "N", spotifyId: "5ctNuquTVDsfMb9jKzsYu0" },
  { id: 54, title: "MONACO", artist: "Bad Bunny", album: "nadie sabe lo que va a pasar mañana", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "BB", spotifyId: "4MjDJD8cW7iVeWInc2Bdyj" },
  { id: 55, title: "Efecto", artist: "Bad Bunny", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "BB", spotifyId: "5Eax0qFko2dh7Rl2lYs3bx" },
  { id: 56, title: "Si Antes Te Hubiera Conocido", artist: "KAROL G", album: "Si Antes Te Hubiera Conocido", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "KG", spotifyId: "6WatFBLVB0x077xWeoVc2k" },
  { id: 57, title: "LUNA", artist: "Feid, ATL Jacob", album: "FERXXOCALIPSIS", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "F", spotifyId: "7bywjHOc0wSjGGbj04XbVi" },
  { id: 58, title: "God's Plan", artist: "Drake", album: "Scorpion", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "D", spotifyId: "6T8cJz5lAqGer9GUHGyelE" },
  { id: 59, title: "What I've Done", artist: "Linkin Park", album: "Minutes to Midnight", genre: "rock", genreLabel: "Rock", cover: "cover-pink", symbol: "LP", spotifyId: "18lR4BzEs7e3qzc0KVkTpU" },
  { id: 60, title: "Mamichula", artist: "Trueno, Nicki Nicole, Bizarrap", album: "Atrevido", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "AR", spotifyId: "0TUW9faHNaBmi89wsYGp9y" },
  { id: 61, title: "HUMBLE.", artist: "Kendrick Lamar", album: "DAMN.", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "KL" },
  { id: 62, title: "SICKO MODE", artist: "Travis Scott, Drake", album: "ASTROWORLD", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "TS" },
  { id: 63, title: "Lucid Dreams", artist: "Juice WRLD", album: "Goodbye & Good Riddance", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "JW" },
  { id: 64, title: "Hotline Bling", artist: "Drake", album: "Views", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "D" },
  { id: 65, title: "Sunflower", artist: "Post Malone, Swae Lee", album: "Spider-Man: Into the Spider-Verse", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "PM" },
  { id: 66, title: "rockstar", artist: "Post Malone, 21 Savage", album: "beerbongs & bentleys", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "PM" },
  { id: 67, title: "Gold Digger", artist: "Kanye West, Jamie Foxx", album: "Late Registration", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "KW" },
  { id: 68, title: "Empire State of Mind", artist: "JAY-Z, Alicia Keys", album: "The Blueprint 3", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "JZ" },
  { id: 69, title: "Candy Shop", artist: "50 Cent, Olivia", album: "The Massacre", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-teal", symbol: "50" },
  { id: 70, title: "Still D.R.E.", artist: "Dr. Dre, Snoop Dogg", album: "2001", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-taupe", symbol: "DR" },
  { id: 71, title: "Juicy", artist: "The Notorious B.I.G.", album: "Ready to Die", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-sage", symbol: "BIG" },
  { id: 72, title: "N.Y. State of Mind", artist: "Nas", album: "Illmatic", genre: "hiphop", genreLabel: "Rap / Hip-hop", cover: "cover-pink", symbol: "N" },
  { id: 73, title: "Bohemian Rhapsody", artist: "Queen", album: "A Night at the Opera", genre: "rock", genreLabel: "Rock", cover: "cover-teal", symbol: "Q" },
  { id: 74, title: "Smells Like Teen Spirit", artist: "Nirvana", album: "Nevermind", genre: "rock", genreLabel: "Rock", cover: "cover-taupe", symbol: "N" },
  { id: 75, title: "Come as You Are", artist: "Nirvana", album: "Nevermind", genre: "rock", genreLabel: "Rock", cover: "cover-sage", symbol: "N" },
  { id: 76, title: "Seven Nation Army", artist: "The White Stripes", album: "Elephant", genre: "rock", genreLabel: "Rock", cover: "cover-pink", symbol: "WS" },
  { id: 77, title: "Mr. Brightside", artist: "The Killers", album: "Hot Fuss", genre: "rock", genreLabel: "Rock", cover: "cover-teal", symbol: "K" },
  { id: 78, title: "Do I Wanna Know?", artist: "Arctic Monkeys", album: "AM", genre: "rock", genreLabel: "Rock", cover: "cover-taupe", symbol: "AM" },
  { id: 79, title: "Sweet Child O' Mine", artist: "Guns N' Roses", album: "Appetite for Destruction", genre: "rock", genreLabel: "Rock", cover: "cover-sage", symbol: "GR" },
  { id: 80, title: "Back In Black", artist: "AC/DC", album: "Back in Black", genre: "rock", genreLabel: "Rock", cover: "cover-pink", symbol: "AC" },
  { id: 81, title: "Under the Bridge", artist: "Red Hot Chili Peppers", album: "Blood Sugar Sex Magik", genre: "rock", genreLabel: "Rock", cover: "cover-teal", symbol: "RH" },
  { id: 82, title: "Crawling", artist: "Linkin Park", album: "Hybrid Theory", genre: "rock", genreLabel: "Rock", cover: "cover-taupe", symbol: "LP" },
  { id: 83, title: "Breaking the Habit", artist: "Linkin Park", album: "Meteora", genre: "rock", genreLabel: "Rock", cover: "cover-sage", symbol: "LP" },
  { id: 84, title: "Zombie", artist: "The Cranberries", album: "No Need to Argue", genre: "rock", genreLabel: "Rock", cover: "cover-pink", symbol: "CR" },
  { id: 85, title: "De Música Ligera", artist: "Soda Stereo", album: "Canción Animal", genre: "rock", genreLabel: "Rock", cover: "cover-teal", symbol: "SS" },
  { id: 86, title: "Persiana Americana", artist: "Soda Stereo", album: "Signos", genre: "rock", genreLabel: "Rock", cover: "cover-taupe", symbol: "SS" },
  { id: 87, title: "Ya Nadie Va a Escuchar Tu Remera", artist: "Patricio Rey y sus Redonditos de Ricota", album: "Oktubre", genre: "rock", genreLabel: "Rock", cover: "cover-sage", symbol: "PR" },
  { id: 88, title: "Shape of You", artist: "Ed Sheeran", album: "÷ (Divide)", genre: "pop", genreLabel: "Pop", cover: "cover-pink", symbol: "ES" },
  { id: 89, title: "bad guy", artist: "Billie Eilish", album: "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?", genre: "pop", genreLabel: "Pop", cover: "cover-teal", symbol: "BE" },
  { id: 90, title: "As It Was", artist: "Harry Styles", album: "Harry's House", genre: "pop", genreLabel: "Pop", cover: "cover-taupe", symbol: "HS" },
  { id: 91, title: "Watermelon Sugar", artist: "Harry Styles", album: "Fine Line", genre: "pop", genreLabel: "Pop", cover: "cover-sage", symbol: "HS" },
  { id: 92, title: "Flowers", artist: "Miley Cyrus", album: "Endless Summer Vacation", genre: "pop", genreLabel: "Pop", cover: "cover-pink", symbol: "MC" },
  { id: 93, title: "Anti-Hero", artist: "Taylor Swift", album: "Midnights", genre: "pop", genreLabel: "Pop", cover: "cover-teal", symbol: "TS" },
  { id: 94, title: "good 4 u", artist: "Olivia Rodrigo", album: "SOUR", genre: "pop", genreLabel: "Pop", cover: "cover-taupe", symbol: "OR" },
  { id: 95, title: "Don't Start Now", artist: "Dua Lipa", album: "Future Nostalgia", genre: "pop", genreLabel: "Pop", cover: "cover-sage", symbol: "DL" },
  { id: 96, title: "Uptown Funk", artist: "Mark Ronson, Bruno Mars", album: "Uptown Special", genre: "pop", genreLabel: "Pop", cover: "cover-pink", symbol: "MR" },
  { id: 97, title: "Save Your Tears", artist: "The Weeknd", album: "After Hours", genre: "pop", genreLabel: "Pop", cover: "cover-teal", symbol: "TW" },
  { id: 98, title: "Espresso", artist: "Sabrina Carpenter", album: "Short n' Sweet", genre: "pop", genreLabel: "Pop", cover: "cover-taupe", symbol: "SC" },
  { id: 99, title: "Despechá", artist: "ROSALÍA", album: "MOTOMAMI +", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "R" },
  { id: 100, title: "TQG", artist: "KAROL G, Shakira", album: "MAÑANA SERÁ BONITO (Bichota Season)", genre: "latin", genreLabel: "Latino / Español", cover: "cover-pink", symbol: "KG" },
  { id: 101, title: "La Camisa Negra", artist: "Juanes", album: "Mi Sangre", genre: "latin", genreLabel: "Latino / Español", cover: "cover-teal", symbol: "J" },
  { id: 102, title: "Vivir Mi Vida", artist: "Marc Anthony", album: "3.0", genre: "latin", genreLabel: "Latino / Español", cover: "cover-taupe", symbol: "MA" },
  { id: 103, title: "Bailando", artist: "Enrique Iglesias, Descemer Bueno, Gente de Zona", album: "Sex and Love", genre: "latin", genreLabel: "Latino / Español", cover: "cover-sage", symbol: "EI" },
  { id: 104, title: "Ojos Así", artist: "Shakira", album: "Dónde Están los Ladrones?", genre: "latin", genreLabel: "Latino / Español", cover: "cover-pink", symbol: "SH" },
  { id: 105, title: "Corazón Partío", artist: "Alejandro Sanz", album: "El Alma al Aire", genre: "latin", genreLabel: "Latino / Español", cover: "cover-teal", symbol: "AS" },
  { id: 106, title: "Safaera", artist: "Bad Bunny, Jowell & Randy, Ñengo Flow", album: "YHLQMDLG", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-taupe", symbol: "BB" },
  { id: 107, title: "Vete", artist: "Bad Bunny", album: "YHLQMDLG", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "BB" },
  { id: 108, title: "Ojitos Lindos", artist: "Bad Bunny, Bomba Estéreo", album: "Un Verano Sin Ti", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "BB" },
  { id: 109, title: "Mía", artist: "Bad Bunny, Drake", album: "X 100PRE", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "BB" },
  { id: 110, title: "Taki Taki", artist: "DJ Snake, Selena Gomez, Ozuna, Cardi B", album: "Carte Blanche", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-taupe", symbol: "DJ" },
  { id: 111, title: "Pepas", artist: "Farruko", album: "Pepas", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-sage", symbol: "FA" },
  { id: 112, title: "Mayores", artist: "Becky G, Bad Bunny", album: "Mayores", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-pink", symbol: "BG" },
  { id: 113, title: "Dura", artist: "Daddy Yankee", album: "Dura", genre: "reggaeton", genreLabel: "Reggaetón", cover: "cover-teal", symbol: "DY" }
];

/* ==========================================================
   COLECCIONES, PLAYLISTS PROPIAS Y MODO ALEATORIO
========================================================== */
const COLLECTIONS = {
  all: {
    title: 'Toda la biblioteca',
    description: 'Todos los temas de Sputify en un solo lugar. Buscá, mezclá o sumá canciones a tus propias playlists.',
    cover: 'cover-teal', symbol: '♫'
  },
  favorites: {
    title: 'Tus favoritos',
    description: 'Los temas que marcaste con ♥. Esta lista crece sola cada vez que tocás un corazón.',
    tagline: 'Tu colección personal',
    cover: 'cover-pink', symbol: '♥',
    empty: 'Todavía no tenés favoritos. Tocá el ♥ de cualquier canción para guardarla acá.'
  },
  hiphop: {
    title: 'Rap / Hip-hop',
    description: 'Rimas rápidas y bases pesadas, de los clásicos de Eminem y 50 Cent a Kendrick y Drake. Ideal para concentrarte o salir a caminar.',
    tagline: 'Eminem, Kendrick',
    cover: 'cover-pink', symbol: 'E'
  },
  rock: {
    title: 'Rock',
    description: 'Guitarras fuertes y estribillos para cantar a los gritos: rock alternativo, clásicos de siempre y rock nacional.',
    tagline: 'Linkin Park, Queen',
    cover: 'cover-teal', symbol: '♫'
  },
  pop: {
    title: 'Pop',
    description: 'Hits pegadizos para cualquier momento del día. Melodías simples que se quedan dando vueltas en la cabeza.',
    tagline: 'Dua Lipa, Harry Styles',
    cover: 'cover-sage', symbol: '✦'
  },
  latin: {
    title: 'En español',
    description: 'Trap, pop y baladas en español, con mucha música argentina: Duki, Trueno, Bizarrap y más.',
    tagline: 'Duki, Bizarrap',
    cover: 'cover-taupe', symbol: 'AR'
  },
  reggaeton: {
    title: 'Reggaetón',
    description: 'Perreo, verano y los clásicos que no pueden faltar en ninguna previa. De Daddy Yankee a Bad Bunny.',
    tagline: 'Bad Bunny, KAROL G',
    cover: 'cover-sage', symbol: '♪'
  }
};
const GENRE_KEYS = ['hiphop', 'rock', 'pop', 'latin', 'reggaeton'];
const PLAYLISTS_KEY = 'sputify-playlists';
const SHUFFLE_KEY = 'sputify-shuffle';
const MAX_PLAYLISTS = 30;
const PLAYLIST_COLORS = [
  { cover: 'cover-pink', label: 'Rosa' },
  { cover: 'cover-teal', label: 'Verde' },
  { cover: 'cover-sage', label: 'Salvia' },
  { cover: 'cover-taupe', label: 'Arena' }
];

const trackList = document.getElementById('track-list');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const playerTitle = document.getElementById('player-title');
const playerArtist = document.getElementById('player-artist');
const playerCover = document.getElementById('player-cover');
const playerLike = document.getElementById('player-like');
const playerStatus = document.getElementById('player-status');
const loginButton = document.getElementById('spotify-login');
const playPauseButton = document.getElementById('play-pause');
const previousButton = document.getElementById('previous-track');
const nextButton = document.getElementById('next-track');
const seekBar = document.getElementById('seek-bar');
const elapsedLabel = document.getElementById('elapsed-time');
const durationLabel = document.getElementById('duration-time');
const volumeBar = document.getElementById('volume-bar');

let currentTrackId = 1;
let activeFilter = 'all';
let searchQuery = '';
let favoriteIds = readFavorites();
let spotifyTokens = readSpotifyTokens();
let spotifyPlayer = null;
let spotifyDeviceId = null;
let spotifySdkLoading = false;
let spotifySdkReady = false;
let pendingTrackId = Number(sessionStorage.getItem(PENDING_TRACK_KEY)) || null;
let playlists = readPlaylists();
let shuffleOn = readShuffle();
let shufflePlayed = new Set();
let playHistory = [];
let playbackSnapshot = null;
let lastAutoAdvance = 0;
let seekDragging = false;
let addMenuTrackId = null;
let dialogContext = { editId: null, addTrackId: null };
let toastTimer = null;

const shuffleButton = document.getElementById('shuffle-toggle');
const sidebarLists = document.getElementById('sidebar-lists');
const userLists = document.getElementById('user-lists');
const collectionTitle = document.getElementById('collection-title');
const collectionDescription = document.getElementById('collection-description');
const collectionMeta = document.getElementById('collection-meta');
const collectionActions = document.getElementById('collection-actions');
const addMenu = document.getElementById('add-menu');
const playlistDialog = document.getElementById('playlist-dialog');
const playlistForm = document.getElementById('playlist-form');
const playlistNameInput = document.getElementById('playlist-name');
const playlistDescriptionInput = document.getElementById('playlist-description');
const playlistError = document.getElementById('playlist-error');
const colorOptions = document.getElementById('color-options');
const dialogTitle = document.getElementById('dialog-title');
const dialogSave = document.getElementById('dialog-save');
const toastBox = document.getElementById('toast');
const emptyText = document.getElementById('empty-text');

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem('sputify-favorites') || '[]');
    return new Set(Array.isArray(saved) ? saved : []);
  } catch (error) { return new Set(); }
}

function saveFavorites() {
  try { localStorage.setItem('sputify-favorites', JSON.stringify([...favoriteIds])); }
  catch (error) { /* Los favoritos siguen funcionando durante esta sesión. */ }
}

function readPlaylists() {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAYLISTS_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .filter(item => item && typeof item.id === 'string' && typeof item.name === 'string')
      .slice(0, MAX_PLAYLISTS)
      .map(item => ({
        id: item.id,
        name: item.name.slice(0, 40),
        description: typeof item.description === 'string' ? item.description.slice(0, 120) : '',
        cover: PLAYLIST_COLORS.some(color => color.cover === item.cover) ? item.cover : 'cover-pink',
        trackIds: Array.isArray(item.trackIds)
          ? [...new Set(item.trackIds.map(Number).filter(id => tracks.some(track => track.id === id)))]
          : []
      }));
  } catch (error) { return []; }
}

function savePlaylists() {
  try { localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists)); }
  catch (error) { showToast('No se pudo guardar en este navegador. La playlist sigue disponible mientras no cierres la página.'); }
}

function readShuffle() {
  try { return localStorage.getItem(SHUFFLE_KEY) === '1'; }
  catch (error) { return false; }
}

function saveShuffle() {
  try { localStorage.setItem(SHUFFLE_KEY, shuffleOn ? '1' : '0'); }
  catch (error) { /* El modo aleatorio sigue activo durante esta sesión. */ }
}

function getPlaylist(id) {
  return playlists.find(list => list.id === id) || null;
}

function activePlaylist() {
  return activeFilter.startsWith('pl:') ? getPlaylist(activeFilter.slice(3)) : null;
}

function createId() {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function pluralSongs(count) {
  return `${count} ${count === 1 ? 'canción' : 'canciones'}`;
}

function showToast(message) {
  if (!toastBox) return;
  toastBox.textContent = message;
  toastBox.hidden = false;
  toastBox.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastBox.classList.remove('is-visible');
    toastBox.hidden = true;
  }, 3200);
}

function readSpotifyTokens() {
  try { return JSON.parse(sessionStorage.getItem(TOKEN_STORAGE_KEY) || 'null'); }
  catch (error) { return null; }
}

function saveSpotifyTokens(tokens) {
  spotifyTokens = {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token || spotifyTokens?.refresh_token || null,
    expires_at: Date.now() + (Number(tokens.expires_in || 3600) * 1000),
    token_type: tokens.token_type || 'Bearer'
  };
  sessionStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(spotifyTokens));
}

function clearSpotifySession() {
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(VERIFIER_STORAGE_KEY);
  sessionStorage.removeItem(STATE_STORAGE_KEY);
  sessionStorage.removeItem(PENDING_TRACK_KEY);
  spotifyTokens = null;
  pendingTrackId = null;
  spotifyDeviceId = null;
  if (spotifyPlayer) spotifyPlayer.disconnect();
  spotifyPlayer = null;
  spotifySdkReady = false;
  setConnectionUi(false);
  setStatus('Desconectado. Conectá Spotify Premium para escuchar canciones completas.');
  setPlaybackControlsEnabled(false);
}

function setStatus(message) {
  playerStatus.textContent = message;
}

function setConnectionUi(connected, label) {
  if (!loginButton) return;
  loginButton.disabled = Boolean(label === 'Conectando…');
  loginButton.classList.toggle('is-connected', connected);
  loginButton.textContent = label || (connected ? 'Spotify conectado' : 'Conectar Spotify');
}

function setPlaybackControlsEnabled(enabled) {
  [playPauseButton, previousButton, nextButton, seekBar, volumeBar].forEach(control => {
    if (control) control.disabled = !enabled;
  });
}

function getTrackById(id) {
  return tracks.find(track => track.id === Number(id)) || null;
}

function getBaseTracks() {
  const list = activePlaylist();
  if (list) return list.trackIds.map(getTrackById).filter(Boolean);
  if (activeFilter === 'all') return tracks;
  if (activeFilter === 'favorites') return tracks.filter(track => favoriteIds.has(track.id));
  return tracks.filter(track => track.genre === activeFilter);
}

function getVisibleTracks() {
  const query = searchQuery.trim().toLocaleLowerCase('es');
  return getBaseTracks().filter(track => {
    const searchable = `${track.title} ${track.artist} ${track.album} ${track.genreLabel}`.toLocaleLowerCase('es');
    return !query || searchable.includes(query);
  });
}

function updatePlayerMetadata(track) {
  if (!track) return;
  currentTrackId = track.id;
  playerTitle.textContent = track.title;
  playerArtist.textContent = `${track.artist} · ${track.genreLabel}`;
  playerCover.className = `now-cover ${track.cover}`;
  playerCover.replaceChildren();
  const icon = document.createElement('span');
  icon.textContent = track.symbol;
  playerCover.appendChild(icon);
  const liked = favoriteIds.has(track.id);
  playerLike.classList.toggle('liked', liked);
  playerLike.textContent = liked ? '♥' : '♡';
  playerLike.setAttribute('aria-pressed', String(liked));
  playerLike.setAttribute('aria-label', liked ? 'Quitar de favoritos' : 'Agregar a favoritos');
  renderTrackList();
}

function base64UrlEncode(bytes) {
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function randomUrlSafeString(byteLength = 64) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

async function createCodeChallenge(verifier) {
  const bytes = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return base64UrlEncode(new Uint8Array(digest));
}

async function beginSpotifyLogin() {
  if (!window.crypto?.subtle) {
    setStatus('Tu navegador no permite la conexión segura. Abrí Sputify desde una dirección https:// o desde http://127.0.0.1 con Live Server.');
    return;
  }
  const verifier = randomUrlSafeString(64);
  const state = randomUrlSafeString(24);
  const challenge = await createCodeChallenge(verifier);
  sessionStorage.setItem(VERIFIER_STORAGE_KEY, verifier);
  sessionStorage.setItem(STATE_STORAGE_KEY, state);

  const params = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: SPOTIFY_REDIRECT_URI,
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
    scope: SPOTIFY_SCOPES
  });
  window.location.assign(`https://accounts.spotify.com/authorize?${params.toString()}`);
}

async function exchangeAuthorizationCode(code, returnedState) {
  const expectedState = sessionStorage.getItem(STATE_STORAGE_KEY);
  const verifier = sessionStorage.getItem(VERIFIER_STORAGE_KEY);
  if (!expectedState || returnedState !== expectedState || !verifier) {
    throw new Error('No se pudo validar la autorización. Volvé a conectar Spotify.');
  }

  const body = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    code_verifier: verifier
  });
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error_description || result.error || 'Spotify rechazó la autorización.');
  saveSpotifyTokens(result);
  sessionStorage.removeItem(VERIFIER_STORAGE_KEY);
  sessionStorage.removeItem(STATE_STORAGE_KEY);
  return result;
}

async function refreshSpotifyToken() {
  if (!spotifyTokens?.refresh_token) return null;
  const body = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    grant_type: 'refresh_token',
    refresh_token: spotifyTokens.refresh_token
  });
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error_description || result.error || 'No se pudo renovar la sesión de Spotify.');
  saveSpotifyTokens(result);
  return spotifyTokens.access_token;
}

async function getAccessToken(forceRefresh = false) {
  if (!spotifyTokens) return null;
  if (!forceRefresh && spotifyTokens.access_token && spotifyTokens.expires_at > Date.now() + 60000) {
    return spotifyTokens.access_token;
  }
  try { return await refreshSpotifyToken(); }
  catch (error) {
    clearSpotifySession();
    throw error;
  }
}

function loadSpotifySdk() {
  if (spotifySdkLoading || spotifySdkReady) return;
  spotifySdkLoading = true;
  window.onSpotifyWebPlaybackSDKReady = createSpotifyPlayer;
  const sdk = document.createElement('script');
  sdk.src = 'https://sdk.scdn.co/spotify-player.js';
  sdk.async = true;
  sdk.onerror = () => {
    spotifySdkLoading = false;
    setStatus('No se pudo cargar el reproductor de Spotify. Revisá tu conexión o los bloqueadores del navegador.');
  };
  document.head.appendChild(sdk);
}

async function createSpotifyPlayer() {
  if (spotifyPlayer || !window.Spotify) return;
  spotifySdkReady = true;
  spotifyPlayer = new Spotify.Player({
    name: 'Sputify Web Player',
    volume: 0.72,
    getOAuthToken: async callback => {
      try {
        const token = await getAccessToken();
        if (token) callback(token);
      } catch (error) {
        setStatus(error.message);
      }
    }
  });

  spotifyPlayer.addListener('ready', ({ device_id }) => {
    spotifyDeviceId = device_id;
    setConnectionUi(true, 'Spotify conectado');
    setPlaybackControlsEnabled(true);
    setStatus('Conectado a Spotify Premium. Elegí una canción y reproducila desde Sputify.');
    if (pendingTrackId) {
      const id = pendingTrackId;
      pendingTrackId = null;
      sessionStorage.removeItem(PENDING_TRACK_KEY);
      playTrack(id);
    }
  });

  spotifyPlayer.addListener('not_ready', () => {
    spotifyDeviceId = null;
    setPlaybackControlsEnabled(false);
    setStatus('El reproductor de Spotify se desconectó. Esperando que vuelva a estar disponible…');
  });

  spotifyPlayer.addListener('player_state_changed', updatePlaybackState);
  spotifyPlayer.addListener('autoplay_failed', () => {
    setStatus('Spotify está conectado. Presioná Play para iniciar la reproducción.');
  });
  spotifyPlayer.addListener('initialization_error', ({ message }) => setStatus(`Error al iniciar Spotify: ${message}`));
  spotifyPlayer.addListener('authentication_error', ({ message }) => setStatus(`Spotify no autorizó el reproductor: ${message}. Volvé a conectar tu cuenta.`));
  spotifyPlayer.addListener('account_error', ({ message }) => setStatus(`La cuenta no puede usar el reproductor web: ${message}. Se necesita Premium.`));
  spotifyPlayer.addListener('playback_error', ({ message }) => setStatus(`Spotify no pudo reproducir este tema: ${message}`));

  setConnectionUi(false, 'Conectando…');
  setStatus('Autorización recibida. Iniciando el reproductor de Spotify…');
  const connected = await spotifyPlayer.connect();
  if (!connected) {
    setConnectionUi(false, 'Reintentar Spotify');
    setStatus('No se pudo conectar el reproductor. Probá volver a conectar Spotify.');
  }
}

async function handleSpotifyApi(path, options = {}) {
  let token = await getAccessToken();
  if (!token) throw new Error('Primero conectá tu cuenta de Spotify.');
  const send = accessToken => fetch(`https://api.spotify.com/v1${path}`, {
    ...options,
    headers: { ...(options.headers || {}), Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }
  });
  let response = await send(token);
  if (response.status === 401) {
    token = await getAccessToken(true);
    response = await send(token);
  }
  if (!response.ok) {
    let detail = '';
    try { const data = await response.json(); detail = data.error?.message || data.error_description || ''; }
    catch (error) { /* La respuesta podría no contener JSON. */ }
    const message = response.status === 403
      ? (detail || 'Spotify bloqueó el control de reproducción. Revisá que tu app permita streaming y que la cuenta Premium sea la que autorizaste.')
      : response.status === 404
        ? 'Spotify no encontró un dispositivo de reproducción activo. Esperá unos segundos y volvé a intentar.'
        : (detail || `Spotify respondió con el error ${response.status}.`);
    throw new Error(message);
  }
  return response;
}

async function resolveSpotifyTrackId(track) {
  if (track.spotifyId) return track.spotifyId;
  const query = `track:"${track.title}" artist:"${track.artist.split(',')[0]}"`;
  const response = await handleSpotifyApi(`/search?type=track&limit=5&q=${encodeURIComponent(query)}`, { method: 'GET' });
  const data = await response.json();
  const candidates = data.tracks?.items || [];
  const wantedArtist = track.artist.split(',')[0].trim().toLowerCase();
  const match = candidates.find(item => item.name.toLowerCase() === track.title.toLowerCase() && item.artists.some(a => a.name.toLowerCase() === wantedArtist)) || candidates[0];
  if (!match) throw new Error(`No encontré “${track.title}” en Spotify.`);
  track.spotifyId = match.id;
  return match.id;
}

async function playTrack(id, { fromHistory = false } = {}) {
  const track = getTrackById(id);
  if (!track) return;
  if (!fromHistory && playHistory[playHistory.length - 1] !== track.id) {
    playHistory.push(track.id);
    if (playHistory.length > 100) playHistory.shift();
  }
  shufflePlayed.add(track.id);
  updatePlayerMetadata(track);
  pendingTrackId = track.id;
  sessionStorage.setItem(PENDING_TRACK_KEY, String(track.id));

  if (!spotifyTokens) {
    setStatus('Elegiste el tema. Tocá “Conectar Spotify” para escuchar la canción completa.');
    return;
  }
  if (!spotifyPlayer || !spotifyDeviceId) {
    setStatus('Spotify se está conectando. El tema quedó preparado para reproducirse…');
    return;
  }

  try {
    const resolvedId = await resolveSpotifyTrackId(track);
    await spotifyPlayer.activateElement();
    await handleSpotifyApi(`/me/player/play?device_id=${encodeURIComponent(spotifyDeviceId)}`, {
      method: 'PUT',
      body: JSON.stringify({ uris: [`spotify:track:${resolvedId}`] })
    });
    pendingTrackId = null;
    sessionStorage.removeItem(PENDING_TRACK_KEY);
    setStatus(`Reproduciendo ${track.title} desde Spotify Premium.`);
  } catch (error) {
    setStatus(error.message);
  }
}

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor((milliseconds || 0) / 1000));
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function updatePlaybackState(state) {
  if (!state) return;
  const current = state.track_window?.current_track;
  const previous = playbackSnapshot;
  const finished = Boolean(previous && !previous.paused && state.paused && state.position === 0
    && current && previous.trackId === current.id
    && previous.position + (Date.now() - previous.time) >= previous.duration - 3500);
  playbackSnapshot = {
    paused: state.paused,
    position: state.position || 0,
    duration: state.duration || 0,
    trackId: current?.id || null,
    time: Date.now()
  };

  if (current) {
    const track = tracks.find(item => item.spotifyId === current.id);
    if (track && track.id !== currentTrackId) updatePlayerMetadata(track);
  }
  playPauseButton.textContent = state.paused ? '▶' : 'Ⅱ';
  playPauseButton.setAttribute('aria-label', state.paused ? 'Reproducir' : 'Pausar');
  if (!seekDragging) {
    seekBar.max = String(state.duration || 1);
    seekBar.value = String(state.position || 0);
    elapsedLabel.textContent = formatTime(state.position);
  }
  durationLabel.textContent = formatTime(state.duration);

  if (finished && Date.now() - lastAutoAdvance > 2500) {
    lastAutoAdvance = Date.now();
    moveWithinSelection(1);
    return;
  }
  if (state.paused && state.position === 0) setStatus('Listo para reproducir desde Spotify.');
}

// La barra avanza sola entre eventos del SDK.
setInterval(() => {
  if (!playbackSnapshot || playbackSnapshot.paused || seekDragging) return;
  const position = Math.min(playbackSnapshot.duration, playbackSnapshot.position + (Date.now() - playbackSnapshot.time));
  seekBar.value = String(position);
  elapsedLabel.textContent = formatTime(position);
}, 500);

function renderTrackList() {
  const visibleTracks = getVisibleTracks();
  const inPlaylistView = Boolean(activePlaylist());
  trackList.replaceChildren();
  updateEmptyState(visibleTracks.length);

  visibleTracks.forEach(track => {
    const row = document.createElement('tr');
    row.className = 'track-row';
    row.dataset.trackId = String(track.id);
    if (track.id === currentTrackId) row.classList.add('is-playing');

    const numberCell = document.createElement('td');
    numberCell.className = 'row-number';
    const loadButton = document.createElement('button');
    loadButton.className = 'row-play';
    loadButton.type = 'button';
    loadButton.dataset.playId = String(track.id);
    loadButton.textContent = '▶';
    loadButton.setAttribute('aria-label', `Reproducir ${track.title}`);
    numberCell.appendChild(loadButton);

    const titleCell = document.createElement('td');
    const titleWrap = document.createElement('div');
    titleWrap.className = 'track-cell';
    const thumb = document.createElement('span');
    thumb.className = `track-thumb ${track.cover}`;
    thumb.setAttribute('aria-hidden', 'true');
    thumb.textContent = track.symbol;
    const copy = document.createElement('span');
    copy.className = 'track-cell-copy';
    const title = document.createElement('strong');
    title.className = 'track-title';
    title.textContent = track.title;
    const artist = document.createElement('span');
    artist.className = 'track-artist';
    artist.textContent = `${track.artist} · ${track.genreLabel}`;
    const spotifyLink = document.createElement('a');
    spotifyLink.className = 'track-spotify';
    spotifyLink.href = track.spotifyId ? `https://open.spotify.com/track/${track.spotifyId}` : `https://open.spotify.com/search/${encodeURIComponent(`${track.title} ${track.artist}`)}`;
    spotifyLink.target = '_blank';
    spotifyLink.rel = 'noopener noreferrer';
    spotifyLink.textContent = 'Abrir en Spotify ↗';
    copy.append(title, artist, spotifyLink);
    titleWrap.append(thumb, copy);
    titleCell.appendChild(titleWrap);

    const albumCell = document.createElement('td');
    albumCell.className = 'album-name';
    albumCell.textContent = track.album;

    const listCell = document.createElement('td');
    listCell.style.textAlign = 'center';
    const listButton = document.createElement('button');
    listButton.type = 'button';
    if (inPlaylistView) {
      listButton.className = 'list-button remove';
      listButton.dataset.removeId = String(track.id);
      listButton.textContent = '✕';
      listButton.setAttribute('aria-label', `Quitar ${track.title} de esta playlist`);
      listButton.title = 'Quitar de esta playlist';
    } else {
      const saved = playlists.some(list => list.trackIds.includes(track.id));
      listButton.className = `list-button${saved ? ' saved' : ''}`;
      listButton.dataset.addId = String(track.id);
      listButton.textContent = saved ? '✓' : '＋';
      listButton.setAttribute('aria-label', `Agregar ${track.title} a una playlist`);
      listButton.setAttribute('aria-haspopup', 'menu');
      listButton.title = 'Agregar a una playlist';
    }
    listCell.appendChild(listButton);

    const favoriteCell = document.createElement('td');
    favoriteCell.style.textAlign = 'center';
    const favoriteButton = document.createElement('button');
    const liked = favoriteIds.has(track.id);
    favoriteButton.className = `heart-button${liked ? ' liked' : ''}`;
    favoriteButton.type = 'button';
    favoriteButton.dataset.favoriteId = String(track.id);
    favoriteButton.setAttribute('aria-label', liked ? 'Quitar de favoritos' : 'Agregar a favoritos');
    favoriteButton.setAttribute('aria-pressed', String(liked));
    favoriteButton.textContent = liked ? '♥' : '♡';
    favoriteCell.appendChild(favoriteButton);

    row.append(numberCell, titleCell, albumCell, listCell, favoriteCell);
    trackList.appendChild(row);
  });
}

function updateEmptyState(visibleCount) {
  emptyState.hidden = visibleCount > 0;
  if (visibleCount > 0) return;
  const list = activePlaylist();
  if (searchQuery.trim()) {
    emptyText.textContent = 'No encontramos canciones con esa búsqueda. Probá con otro título o artista.';
  } else if (list) {
    emptyText.textContent = 'Esta playlist está vacía. Volvé a “Todas las canciones” y tocá ＋ en un tema para agregarlo.';
  } else if (activeFilter === 'favorites') {
    emptyText.textContent = COLLECTIONS.favorites.empty;
  } else {
    emptyText.textContent = 'No hay canciones en esta colección todavía.';
  }
}

function getCollectionInfo() {
  const list = activePlaylist();
  if (list) {
    return {
      title: list.name,
      description: list.description || 'Una playlist armada por vos. Sumá más temas con el botón ＋ de la biblioteca.',
      cover: list.cover, symbol: '♫', isPlaylist: true
    };
  }
  return { ...(COLLECTIONS[activeFilter] || COLLECTIONS.all), isPlaylist: false };
}

function renderCollectionPanel() {
  const info = getCollectionInfo();
  const count = getBaseTracks().length;
  collectionTitle.textContent = info.title;
  collectionDescription.textContent = info.description;
  collectionMeta.textContent = info.isPlaylist ? `PLAYLIST · ${pluralSongs(count)}` : `${pluralSongs(count)}`;

  collectionActions.replaceChildren();
  const actions = [
    ['play', '▶ Reproducir'],
    ['shuffle', '⤮ Aleatorio']
  ];
  if (info.isPlaylist) actions.push(['edit', '✎ Editar'], ['delete', '🗑 Eliminar']);
  actions.forEach(([name, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `panel-button${name === 'delete' ? ' danger' : ''}`;
    button.dataset.panelAction = name;
    button.textContent = label;
    if ((name === 'play' || name === 'shuffle') && count === 0) button.disabled = true;
    collectionActions.appendChild(button);
  });
}

function renderSidebar() {
  const makeItem = (key, info, subtitle, active) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `sidebar-playlist${active ? ' is-active' : ''}`;
    button.dataset.mix = key;
    const cover = document.createElement('span');
    cover.className = `sidebar-cover ${info.cover}`;
    cover.textContent = info.symbol;
    const text = document.createElement('span');
    const strong = document.createElement('strong');
    strong.textContent = info.title;
    const small = document.createElement('small');
    small.textContent = subtitle;
    text.append(strong, small);
    button.append(cover, text);
    return button;
  };

  sidebarLists.replaceChildren();
  ['favorites', ...GENRE_KEYS].forEach(key => {
    const info = COLLECTIONS[key];
    const count = key === 'favorites'
      ? favoriteIds.size
      : tracks.filter(track => track.genre === key).length;
    sidebarLists.appendChild(makeItem(key, info, key === 'favorites' ? `${count} ${count === 1 ? 'tema' : 'temas'} · ${info.tagline}` : `${count} temas · ${info.tagline}`, activeFilter === key));
  });

  userLists.replaceChildren();
  if (!playlists.length) {
    const hint = document.createElement('button');
    hint.type = 'button';
    hint.className = 'sidebar-empty';
    hint.dataset.newPlaylist = '';
    hint.textContent = '＋ Creá tu primera playlist';
    userLists.appendChild(hint);
  }
  playlists.forEach(list => {
    userLists.appendChild(makeItem(`pl:${list.id}`, { title: list.name, cover: list.cover, symbol: list.name.trim().charAt(0).toUpperCase() || '♫' },
      `${list.trackIds.length} ${list.trackIds.length === 1 ? 'tema' : 'temas'}`, activeFilter === `pl:${list.id}`));
  });
}

function renderPlaylistChips() {
  const row = document.querySelector('.filter-row');
  if (!row) return;
  row.querySelectorAll('[data-dynamic]').forEach(chip => chip.remove());
  playlists.forEach(list => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `filter-chip${activeFilter === `pl:${list.id}` ? ' active' : ''}`;
    chip.dataset.filter = `pl:${list.id}`;
    chip.dataset.dynamic = '';
    chip.textContent = `♫ ${list.name}`;
    row.appendChild(chip);
  });
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'filter-chip chip-new';
  add.dataset.dynamic = '';
  add.dataset.newPlaylist = '';
  add.textContent = '＋ Nueva playlist';
  row.appendChild(add);
}

function refreshViews() {
  renderTrackList();
  renderCollectionPanel();
  renderSidebar();
  renderPlaylistChips();
}

function toggleFavorite(id) {
  const numericId = Number(id);
  if (!getTrackById(numericId)) return;
  if (favoriteIds.has(numericId)) favoriteIds.delete(numericId);
  else favoriteIds.add(numericId);
  saveFavorites();
  if (currentTrackId) updatePlayerMetadata(getTrackById(currentTrackId));
  renderCollectionPanel();
  renderSidebar();
}

function setFilter(filter) {
  activeFilter = filter;
  shufflePlayed = new Set();
  document.querySelectorAll('[data-filter]').forEach(button => {
    button.classList.toggle('active', button.dataset.filter === filter);
  });
  refreshViews();
}

function selectionTracks() {
  const visible = getVisibleTracks();
  return visible.length ? visible : [];
}

function pickRandomTrack(selection) {
  const others = selection.filter(track => track.id !== currentTrackId);
  if (!others.length) return selection[0] || null;
  let pool = others.filter(track => !shufflePlayed.has(track.id));
  if (!pool.length) {
    shufflePlayed = new Set([currentTrackId]);
    pool = others;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

function startSelection({ forceShuffle = false } = {}) {
  const selection = selectionTracks();
  if (!selection.length) {
    setStatus('No hay canciones en esta selección todavía.');
    showToast('No hay canciones para reproducir en esta lista.');
    return;
  }
  if (forceShuffle && !shuffleOn) setShuffle(true);
  shufflePlayed = new Set();
  if (shuffleOn) {
    const track = selection[Math.floor(Math.random() * selection.length)];
    playTrack(track.id);
  } else {
    playTrack(selection[0].id);
  }
}

function moveWithinSelection(direction) {
  const selection = selectionTracks();
  const pool = selection.length ? selection : tracks;
  if (shuffleOn) {
    if (direction < 0 && playHistory.length > 1) {
      playHistory.pop();
      playTrack(playHistory[playHistory.length - 1], { fromHistory: true });
      return;
    }
    const track = pickRandomTrack(pool);
    if (track) playTrack(track.id);
    return;
  }
  let index = pool.findIndex(track => track.id === currentTrackId);
  if (index < 0) index = direction > 0 ? -1 : 0;
  const nextIndex = (index + direction + pool.length) % pool.length;
  playTrack(pool[nextIndex].id);
}

function setShuffle(value) {
  shuffleOn = Boolean(value);
  shufflePlayed = new Set(currentTrackId ? [currentTrackId] : []);
  saveShuffle();
  if (shuffleButton) {
    shuffleButton.classList.toggle('active', shuffleOn);
    shuffleButton.setAttribute('aria-pressed', String(shuffleOn));
    shuffleButton.title = shuffleOn ? 'Modo aleatorio activado' : 'Modo aleatorio desactivado';
  }
  document.querySelectorAll('[data-shuffle-all],[data-panel-action="shuffle"]').forEach(button => {
    button.classList.toggle('is-on', shuffleOn);
  });
}

/* ---------- Playlists: crear, editar, eliminar y agregar temas ---------- */
function openPlaylistDialog({ editId = null, addTrackId = null } = {}) {
  closeAddMenu();
  const editing = editId ? getPlaylist(editId) : null;
  if (!editing && playlists.length >= MAX_PLAYLISTS) {
    showToast(`Llegaste al máximo de ${MAX_PLAYLISTS} playlists. Eliminá alguna para crear otra.`);
    return;
  }
  dialogContext = { editId: editing ? editing.id : null, addTrackId };
  dialogTitle.textContent = editing ? 'Editar playlist' : 'Nueva playlist';
  dialogSave.textContent = editing ? 'Guardar cambios' : 'Crear playlist';
  playlistNameInput.value = editing ? editing.name : '';
  playlistDescriptionInput.value = editing ? editing.description : '';
  playlistError.hidden = true;

  const selected = editing ? editing.cover : PLAYLIST_COLORS[playlists.length % PLAYLIST_COLORS.length].cover;
  colorOptions.replaceChildren();
  PLAYLIST_COLORS.forEach(color => {
    const label = document.createElement('label');
    label.className = `color-choice ${color.cover}`;
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'cover';
    input.value = color.cover;
    input.checked = color.cover === selected;
    input.setAttribute('aria-label', color.label);
    const dot = document.createElement('span');
    dot.setAttribute('aria-hidden', 'true');
    label.append(input, dot);
    colorOptions.appendChild(label);
  });

  if (typeof playlistDialog.showModal === 'function') playlistDialog.showModal();
  else playlistDialog.setAttribute('open', '');
  playlistNameInput.focus();
}

function closePlaylistDialog() {
  if (typeof playlistDialog.close === 'function') playlistDialog.close();
  else playlistDialog.removeAttribute('open');
}

function submitPlaylistForm(event) {
  event.preventDefault();
  const name = playlistNameInput.value.trim().replace(/\s+/g, ' ');
  const description = playlistDescriptionInput.value.trim().replace(/\s+/g, ' ');
  const cover = playlistForm.querySelector('input[name="cover"]:checked')?.value || 'cover-pink';
  const duplicated = playlists.some(list => list.id !== dialogContext.editId && list.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'));

  if (!name) { playlistError.textContent = 'Poné un nombre para tu playlist.'; playlistError.hidden = false; playlistNameInput.focus(); return; }
  if (duplicated) { playlistError.textContent = 'Ya tenés una playlist con ese nombre. Probá con otro.'; playlistError.hidden = false; playlistNameInput.focus(); return; }

  if (dialogContext.editId) {
    const list = getPlaylist(dialogContext.editId);
    if (list) Object.assign(list, { name, description, cover });
    savePlaylists();
    closePlaylistDialog();
    refreshViews();
    showToast(`Guardaste los cambios de “${name}”.`);
    return;
  }

  const list = { id: createId(), name, description, cover, trackIds: [] };
  const addId = dialogContext.addTrackId;
  if (addId && getTrackById(addId)) list.trackIds.push(Number(addId));
  playlists.push(list);
  savePlaylists();
  closePlaylistDialog();
  if (addId) {
    refreshViews();
    showToast(`Creaste “${name}” y agregaste el tema.`);
  } else {
    setFilter(`pl:${list.id}`);
    document.getElementById('canciones').scrollIntoView({ behavior: 'smooth' });
    showToast(`Creaste “${name}”. Agregá temas con el botón ＋.`);
  }
}

function deletePlaylist(id) {
  const list = getPlaylist(id);
  if (!list) return;
  if (!window.confirm(`¿Eliminar la playlist “${list.name}”? Las canciones no se borran de la biblioteca.`)) return;
  playlists = playlists.filter(item => item.id !== id);
  savePlaylists();
  if (activeFilter === `pl:${id}`) setFilter('all'); else refreshViews();
  showToast(`Eliminaste “${list.name}”.`);
}

function toggleTrackInPlaylist(playlistId, trackId) {
  const list = getPlaylist(playlistId);
  const id = Number(trackId);
  if (!list || !getTrackById(id)) return;
  const index = list.trackIds.indexOf(id);
  if (index >= 0) {
    list.trackIds.splice(index, 1);
    showToast(`Quitaste el tema de “${list.name}”.`);
  } else {
    list.trackIds.push(id);
    showToast(`Agregaste el tema a “${list.name}”.`);
  }
  savePlaylists();
  refreshViews();
}

function removeFromActivePlaylist(trackId) {
  const list = activePlaylist();
  if (!list) return;
  list.trackIds = list.trackIds.filter(id => id !== Number(trackId));
  savePlaylists();
  refreshViews();
  showToast(`Quitaste el tema de “${list.name}”.`);
}

function openAddMenu(button, trackId) {
  if (addMenuTrackId === Number(trackId) && !addMenu.hidden) { closeAddMenu(); return; }
  addMenuTrackId = Number(trackId);
  addMenu.replaceChildren();

  const heading = document.createElement('p');
  heading.className = 'add-menu-title';
  heading.textContent = 'Agregar a…';
  addMenu.appendChild(heading);

  playlists.forEach(list => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'add-menu-item';
    item.setAttribute('role', 'menuitemcheckbox');
    const included = list.trackIds.includes(addMenuTrackId);
    item.setAttribute('aria-checked', String(included));
    item.dataset.togglePlaylist = list.id;
    const mark = document.createElement('span');
    mark.className = 'add-menu-check';
    mark.textContent = included ? '✓' : '';
    const label = document.createElement('span');
    label.textContent = list.name;
    item.append(mark, label);
    addMenu.appendChild(item);
  });

  const create = document.createElement('button');
  create.type = 'button';
  create.className = 'add-menu-item add-menu-new';
  create.dataset.newPlaylistFor = String(addMenuTrackId);
  create.setAttribute('role', 'menuitem');
  create.textContent = '＋ Nueva playlist';
  addMenu.appendChild(create);

  addMenu.hidden = false;
  const rect = button.getBoundingClientRect();
  const menuWidth = addMenu.offsetWidth;
  const menuHeight = addMenu.offsetHeight;
  const left = Math.max(10, Math.min(window.innerWidth - menuWidth - 10, rect.right - menuWidth));
  const below = rect.bottom + 6;
  const top = below + menuHeight > window.innerHeight - 10 ? Math.max(10, rect.top - menuHeight - 6) : below;
  addMenu.style.left = `${left}px`;
  addMenu.style.top = `${top}px`;
  addMenu.querySelector('button')?.focus({ preventScroll: true });
}

function closeAddMenu() {
  addMenu.hidden = true;
  addMenuTrackId = null;
}

trackList.addEventListener('click', event => {
  const loadControl = event.target.closest('[data-play-id]');
  const favoriteControl = event.target.closest('[data-favorite-id]');
  const addControl = event.target.closest('[data-add-id]');
  const removeControl = event.target.closest('[data-remove-id]');
  if (loadControl) playTrack(Number(loadControl.dataset.playId));
  if (favoriteControl) toggleFavorite(favoriteControl.dataset.favoriteId);
  if (addControl) {
    event.stopPropagation();
    openAddMenu(addControl, addControl.dataset.addId);
  }
  if (removeControl) removeFromActivePlaylist(removeControl.dataset.removeId);
});

addMenu.addEventListener('click', event => {
  const toggle = event.target.closest('[data-toggle-playlist]');
  const create = event.target.closest('[data-new-playlist-for]');
  if (toggle) {
    const trackId = addMenuTrackId;
    closeAddMenu();
    toggleTrackInPlaylist(toggle.dataset.togglePlaylist, trackId);
  }
  if (create) {
    const trackId = Number(create.dataset.newPlaylistFor);
    openPlaylistDialog({ addTrackId: trackId });
  }
});

collectionActions.addEventListener('click', event => {
  const control = event.target.closest('[data-panel-action]');
  if (!control) return;
  const action = control.dataset.panelAction;
  const list = activePlaylist();
  if (action === 'play') startSelection();
  if (action === 'shuffle') startSelection({ forceShuffle: true });
  if (action === 'edit' && list) openPlaylistDialog({ editId: list.id });
  if (action === 'delete' && list) deletePlaylist(list.id);
});

document.addEventListener('click', event => {
  if (!addMenu.hidden && !event.target.closest('#add-menu') && !event.target.closest('[data-add-id]')) closeAddMenu();

  const mixControl = event.target.closest('[data-mix]');
  const filterControl = event.target.closest('[data-filter]');
  const loadAllControl = event.target.closest('[data-play-all]');
  const shuffleAllControl = event.target.closest('[data-shuffle-all]');
  const newPlaylistControl = event.target.closest('[data-new-playlist]');

  if (mixControl) {
    const key = mixControl.dataset.mix;
    const valid = key === 'favorites' || GENRE_KEYS.includes(key) || (key.startsWith('pl:') && getPlaylist(key.slice(3)));
    if (valid) {
      setFilter(key);
      document.getElementById('canciones').scrollIntoView({ behavior: 'smooth' });
      // Las colecciones del menú lateral solo se abren; las tarjetas de género también empiezan a sonar.
      if (mixControl.classList.contains('mix-card')) startSelection();
    }
  }
  if (filterControl) setFilter(filterControl.dataset.filter);
  if (loadAllControl) {
    if (loadAllControl.dataset.scope === 'library') setFilter('all');
    startSelection();
  }
  if (shuffleAllControl) {
    if (shuffleAllControl.dataset.scope === 'library') setFilter('all');
    startSelection({ forceShuffle: true });
  }
  if (newPlaylistControl) openPlaylistDialog();
});

document.getElementById('new-playlist-btn').addEventListener('click', () => openPlaylistDialog());
playlistForm.addEventListener('submit', submitPlaylistForm);
document.getElementById('dialog-cancel').addEventListener('click', closePlaylistDialog);
playlistDialog.addEventListener('click', event => { if (event.target === playlistDialog) closePlaylistDialog(); });
window.addEventListener('scroll', event => { if (!event.target.closest?.('#add-menu')) closeAddMenu(); }, true);
window.addEventListener('resize', closeAddMenu);
if (shuffleButton) shuffleButton.addEventListener('click', () => {
  setShuffle(!shuffleOn);
  showToast(shuffleOn ? 'Modo aleatorio activado.' : 'Modo aleatorio desactivado.');
});

searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value;
  shufflePlayed = new Set();
  renderTrackList();
});

document.getElementById('search-form').addEventListener('submit', event => {
  event.preventDefault();
  document.getElementById('canciones').scrollIntoView({ behavior: 'smooth' });
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeAddMenu();
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
  }
});

loginButton.addEventListener('click', () => {
  if (spotifyTokens && spotifyPlayer) {
    clearSpotifySession();
  } else {
    beginSpotifyLogin().catch(error => setStatus(error.message));
  }
});

playPauseButton.addEventListener('click', async () => {
  if (!spotifyPlayer) {
    setStatus('Conectá Spotify para reproducir canciones completas.');
    return;
  }
  try { await spotifyPlayer.togglePlay(); }
  catch (error) { setStatus(`No se pudo cambiar la reproducción: ${error.message}`); }
});
previousButton.addEventListener('click', () => moveWithinSelection(-1));
nextButton.addEventListener('click', () => moveWithinSelection(1));
seekBar.addEventListener('input', () => {
  seekDragging = true;
  elapsedLabel.textContent = formatTime(Number(seekBar.value));
});
seekBar.addEventListener('change', async () => {
  seekDragging = false;
  if (!spotifyPlayer) return;
  try {
    await spotifyPlayer.seek(Number(seekBar.value));
    if (playbackSnapshot) { playbackSnapshot.position = Number(seekBar.value); playbackSnapshot.time = Date.now(); }
  } catch (error) { setStatus(`No se pudo mover la canción: ${error.message}`); }
});
volumeBar.addEventListener('input', async () => {
  if (!spotifyPlayer) return;
  try { await spotifyPlayer.setVolume(Number(volumeBar.value) / 100); }
  catch (error) { setStatus(`No se pudo cambiar el volumen: ${error.message}`); }
});
playerLike.addEventListener('click', () => {
  if (currentTrackId) toggleFavorite(currentTrackId);
});

async function initializeSpotify() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const state = params.get('state');
  const authError = params.get('error');

  if (authError) {
    history.replaceState({}, document.title, SPOTIFY_REDIRECT_URI);
    setStatus(`Spotify canceló la autorización: ${authError}. Podés intentarlo nuevamente.`);
    return;
  }
  if (code) {
    try {
      setConnectionUi(false, 'Autorizando…');
      await exchangeAuthorizationCode(code, state);
      history.replaceState({}, document.title, SPOTIFY_REDIRECT_URI);
      loadSpotifySdk();
      return;
    } catch (error) {
      history.replaceState({}, document.title, SPOTIFY_REDIRECT_URI);
      setConnectionUi(false, 'Conectar Spotify');
      setStatus(error.message);
      return;
    }
  }

  if (spotifyTokens?.refresh_token || (spotifyTokens?.access_token && spotifyTokens.expires_at > Date.now())) {
    setConnectionUi(false, 'Conectando…');
    loadSpotifySdk();
  } else {
    setConnectionUi(false, 'Conectar Spotify');
    setStatus('Conectá tu cuenta Spotify Premium para escuchar las canciones completas desde Sputify.');
  }
}

setShuffle(shuffleOn);
refreshViews();
updatePlayerMetadata(getTrackById(1));
setPlaybackControlsEnabled(false);
initializeSpotify();
