import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { ArrowDown, ArrowLeft, ArrowRight, BadgeCheck, BookOpen, ChevronDown, Compass, ExternalLink, Leaf, Menu, MapPin, Search, Shield, Sparkles, Sprout, Trophy, X } from 'lucide-react'
import { biomes, kindOptions, mapLocations, missions, questions, species, statusOptions, type Biome, type Question, type Species } from './data'

const MapPage = lazy(() => import('./MapPage'))

type Page = 'home' | 'biomes' | 'biome' | 'species' | 'flora' | 'quests' | 'quiz' | 'map' | 'learn' | 'profile'
type Progress = { xp: number; completed: string[]; badges: string[]; discovered: string[]; quizScore: number; player: string }
const emptyProgress: Progress = { xp: 0, completed: [], badges: [], discovered: [], quizScore: 0, player: 'Explorer' }
const progressKey = 'wildcraft-guest-progress-v1'

function readProgress(): Progress {
  try {
    const raw = localStorage.getItem(progressKey)
    return raw ? { ...emptyProgress, ...JSON.parse(raw) as Partial<Progress> } : emptyProgress
  } catch { return emptyProgress }
}

function levelFor(xp: number) { return Math.floor(xp / 250) + 1 }
function levelProgress(xp: number) { return xp % 250 }
function scrollTop() { const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }) }
function dailyQuestion() { const date = new Date(); return questions[(date.getDate() + date.getMonth()) % questions.length] }

function App() {
  const [page, setPage] = useState<Page>('home')
  const [progress, setProgress] = useState<Progress>(readProgress)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [selectedBiome, setSelectedBiome] = useState<Biome | null>(null)
  const [selectedSpecies, setSelectedSpecies] = useState<Species | null>(null)
  const [query, setQuery] = useState('')
  const [kindFilter, setKindFilter] = useState('All life')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [currentMission, setCurrentMission] = useState<(typeof missions)[number] | null>(null)
  const [quizList, setQuizList] = useState<Question[]>(questions)
  const [quizIndex, setQuizIndex] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const [roundScore, setRoundScore] = useState(0)
  const [roundDone, setRoundDone] = useState(false)
  const [selectedPark, setSelectedPark] = useState(mapLocations[0])
  const [playerInput, setPlayerInput] = useState('')
  const [openLesson, setOpenLesson] = useState<number | null>(null)

  useEffect(() => { localStorage.setItem(progressKey, JSON.stringify(progress)) }, [progress])

  const go = (next: Page) => { setPage(next); setMobileMenu(false); scrollTop() }
  const discover = (creature: Species) => {
    setProgress(old => old.discovered.includes(creature.name) ? old : { ...old, discovered: [...old.discovered, creature.name] })
    setSelectedSpecies(creature)
  }
  const startMission = (mission: (typeof missions)[number]) => {
    setCurrentMission(mission)
    const first = mission.q
    const second = (first + 2) % questions.length
    setQuizList([questions[first], questions[second]])
    setQuizIndex(0); setAnswer(null); setRoundScore(0); setRoundDone(false); go('quiz')
  }
  const startOpenQuiz = () => {
    const shuffled = [...questions].sort(() => Math.random() - 0.5)
    setCurrentMission(null); setQuizList(shuffled); setQuizIndex(0); setAnswer(null); setRoundScore(0); setRoundDone(false); go('quiz')
  }
  const startDailyQuiz = () => {
    setCurrentMission(null); setQuizList([dailyQuestion()]); setQuizIndex(0); setAnswer(null); setRoundScore(0); setRoundDone(false); go('quiz')
  }
  const answerQuestion = (choice: number) => {
    if (answer !== null) return
    setAnswer(choice)
    if (choice === quizList[quizIndex].correct) setRoundScore(value => value + 1)
  }
  const nextQuestion = () => {
    if (quizIndex < quizList.length - 1) { setQuizIndex(value => value + 1); setAnswer(null); return }
    setRoundDone(true)
    const earned = roundScore
    const gain = earned * 25 + (currentMission ? currentMission.reward : 0)
    setProgress(old => {
      const firstFinish = currentMission && !old.completed.includes(currentMission.id)
      const completed = firstFinish && currentMission ? [...old.completed, currentMission.id] : old.completed
      const badges = firstFinish && currentMission && !old.badges.includes(currentMission.badge) ? [...old.badges, currentMission.badge] : old.badges
      return { ...old, xp: old.xp + (firstFinish || !currentMission ? gain : earned * 25), completed, badges, quizScore: old.quizScore + earned }
    })
  }
  const filtered = useMemo(() => species.filter(item => {
    const matchesQuery = `${item.name} ${item.scientific} ${item.biome}`.toLowerCase().includes(query.toLowerCase())
    const matchesKind = kindFilter === 'All life' || item.kind === kindFilter
    const matchesStatus = statusFilter === 'All statuses' || item.status === statusFilter
    return matchesQuery && matchesKind && matchesStatus
  }), [query, kindFilter, statusFilter])

  const navItems: Array<[Page, string]> = [['home', 'World'], ['biomes', 'Biomes'], ['species', 'Field guide'], ['quests', 'Quests'], ['map', 'Map'], ['flora', 'Flora'], ['learn', 'Learn']]

  return <MotionConfig reducedMotion="user"><>
    <Header page={page} navItems={navItems} onNavigate={go} mobileMenu={mobileMenu} setMobileMenu={setMobileMenu} progress={progress} />
    <AnimatePresence mode="wait">
      <motion.main key={page + (page === 'biome' ? selectedBiome?.id : '')} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .22 }}>
        {page === 'home' && <Home go={go} setBiome={biome => { setSelectedBiome(biome); go('biome') }} discover={discover} progress={progress} startDaily={startDailyQuiz} />}
        {page === 'biomes' && <BiomesPage setBiome={biome => { setSelectedBiome(biome); go('biome') }} />}
        {page === 'biome' && selectedBiome && <BiomePage biome={selectedBiome} go={go} discover={discover} back={() => go('biomes')} />}
        {page === 'species' && <SpeciesPage query={query} setQuery={setQuery} kind={kindFilter} setKind={setKindFilter} status={statusFilter} setStatus={setStatusFilter} filtered={filtered} discover={discover} />}
        {page === 'flora' && <FloraPage discover={discover} />}
        {page === 'quests' && <QuestsPage progress={progress} startMission={startMission} go={go} />}
        {page === 'quiz' && <QuizPage currentMission={currentMission} quizList={quizList} quizIndex={quizIndex} answer={answer} answerQuestion={answerQuestion} nextQuestion={nextQuestion} roundDone={roundDone} roundScore={roundScore} progress={progress} go={go} />}
        {page === 'map' && <Suspense fallback={<div className="page-wrap wrap loading-state">Loading the living map…</div>}><MapPage selectedPark={selectedPark} setSelectedPark={setSelectedPark} /></Suspense>}
        {page === 'learn' && <LearnPage openLesson={openLesson} setOpenLesson={setOpenLesson} startQuiz={startOpenQuiz} />}
        {page === 'profile' && <ProfilePage progress={progress} playerInput={playerInput} setPlayerInput={setPlayerInput} savePlayer={() => { const name = playerInput.trim(); if (name) setProgress(old => ({ ...old, player: name.slice(0, 20) })); setPlayerInput('') }} discover={discover} />}
      </motion.main>
    </AnimatePresence>
    <Footer go={go} />
    {selectedSpecies && <SpeciesModal creature={selectedSpecies} close={() => setSelectedSpecies(null)} />}
  </></MotionConfig>
}

function Header({ page, navItems, onNavigate, mobileMenu, setMobileMenu, progress }: { page: Page; navItems: Array<[Page, string]>; onNavigate: (page: Page) => void; mobileMenu: boolean; setMobileMenu: (value: boolean) => void; progress: Progress }) {
  return <header className="site-header">
    <button className="brand" onClick={() => onNavigate('home')} aria-label="WILDCRAFT home">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span><span className="brand-word">WILD<span>CRAFT</span><small>FIELD NOTES · 01</small></span>
    </button>
    <nav id="main-navigation" className={`main-nav ${mobileMenu ? 'is-open' : ''}`} aria-label="Main navigation">
      {navItems.map(([to, label]) => <button key={to} className={page === to || (page === 'biome' && to === 'biomes') ? 'active' : ''} onClick={() => onNavigate(to)}>{label}</button>)}
    </nav>
    <div className="header-right"><button className="player-chip" onClick={() => onNavigate('profile')} aria-label={`Player profile, level ${levelFor(progress.xp)}`}><span className="player-avatar">{progress.player.slice(0, 1).toUpperCase()}</span><span>LVL {String(levelFor(progress.xp)).padStart(2, '0')}</span></button><button className="menu-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-expanded={mobileMenu} aria-controls="main-navigation" aria-label={mobileMenu ? 'Close menu' : 'Open menu'}>{mobileMenu ? <X /> : <Menu />}</button></div>
  </header>
}

function Home({ go, setBiome, discover, progress, startDaily }: { go: (page: Page) => void; setBiome: (biome: Biome) => void; discover: (species: Species) => void; progress: Progress; startDaily: () => void }) {
  const daily = dailyQuestion()
  return <>
    <section className="hero wrap">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> AN INTERACTIVE FIELD GUIDE <span className="eyebrow-code">IN · 26°N</span></div>
        <h1>THE WILD<br />IS WORTH <span>SAVING.</span></h1>
        <p className="hero-deck">An adventure through the endangered flora and fauna of the Indian Subcontinent.</p>
        <div className="hero-actions"><button className="btn btn-primary" onClick={() => go('biomes')}><Compass size={17} /> Start exploring <ArrowRight size={16} /></button><button className="btn btn-quiet" onClick={() => go('species')}>Discover species <ArrowRight size={15} /></button></div>
        <div className="hero-footnote"><span className="scroll-glyph"><ArrowDown size={14} /></span> SCROLL TO BEGIN YOUR FIELD NOTES</div>
      </div>
      <VoxelWorld />
      <div className="hero-label"><span>ZONE 01</span><b>EDGE OF THE MONSOON</b><span>• {species.length} SPECIES LOGGED</span></div>
    </section>

    <section className="stats-strip wrap" aria-label="Project overview">
      <Stat value={String(biomes.length)} label="Living biomes" icon="◈" /><Stat value={String(species.length)} label="Field guide entries" icon="✳" /><Stat value={String(progress.discovered.length).padStart(2, '0')} label="Species discovered" icon="⌖" /><div className="stat-note"><span className="live-dot" /> YOUR WORLD IS GROWING <small>Guest progress saves on this device</small></div>
    </section>

    <section className="section wrap"><SectionHead kicker="PICK A PATH" title="Every world has a story." text="Step into the landscapes shaping life across the subcontinent." link="View all biomes" onLink={() => go('biomes')} />
      <div className="biome-grid home-biomes">{biomes.slice(0, 4).map((biome, i) => <BiomeCard key={biome.id} biome={biome} index={i} onClick={() => setBiome(biome)} />)}</div>
    </section>

    <section className="section section-dark"><div className="wrap"><SectionHead kicker="FIELD GUIDE / SPECIMENS" title="Meet the rare & remarkable." text="Every creature has a place in the web of life. Start with one story." link="Open the field guide" onLink={() => go('species')} dark />
      <div className="specimen-row">{species.filter(item => ['Snow leopard', 'Purple frog', 'Red sanders', 'Gharial'].includes(item.name)).map((item, index) => <SpeciesCard key={item.name} item={item} onClick={() => discover(item)} compact index={index} />)}</div>
    </div></section>

    <section className="section wrap split-section"><div><span className="section-kicker"><Sparkles size={15} /> TODAY'S FIELD CHALLENGE</span><h2>Small choices.<br /><em>Wild impact.</em></h2><p className="section-copy">Answer a quick ecology question. Every correct answer adds a little knowledge and a little XP.</p><button className="btn btn-primary" onClick={startDaily}>Take the daily challenge <ArrowRight size={16} /></button></div><div className="daily-card"><div className="daily-top"><span className="quest-tag">DAILY QUEST</span><span className="xp-pill">+25 XP</span></div><div className="pixel-sun">✳</div><p>{daily.prompt}</p><span className="tiny-label">A NEW QUESTION EVERY DAY</span><button className="card-arrow" onClick={startDaily} aria-label="Start today's challenge"><ArrowRight /></button></div></section>

    <section className="section story-band"><div className="wrap story-inner"><div><span className="section-kicker">FIELD REPORT 003 · WESTERN GHATS</span><h2>Not just a frog.<br />A <em>living fossil.</em></h2></div><p>The purple frog spends most of its life underground. For a few rainy weeks, it surfaces to call, breed, and remind us how much life stays hidden beneath our feet.</p><button className="text-link light-link" onClick={() => discover(species.find(s => s.name === 'Purple frog')!)}>Read its field note <ArrowRight size={16} /></button></div></section>

    <section className="section wrap"><SectionHead kicker="LATEST CONSERVATION STORIES" title="Good work in the wild." text="Recent updates from conservation teams and the landscapes they protect." link="Browse conservation quests" onLink={() => go('quests')} /><div className="story-grid"><StoryCard date="28 MAR 2026 · KUTCH" title="A Great Indian Bustard chick hatches in Kutch" text="A cross-state conservation effort moved an incubated egg to a wild nest, where a foster mother hatched and is rearing the chick." source="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2246400&lang=1&reg=1" sourceLabel="Ministry of Environment, Forest and Climate Change · PIB" mark="🪶" /><StoryCard date="07 AUG 2025 · SOUTH ASIA" title="Greater one-horned rhinos continue to recover" text="IUCN reports 4,075 rhinos in India and Nepal by the end of March 2025, while stressing that conservation gains need sustained protection." source="https://iucn.org/press-release/202508/poaching-african-rhinos-down-drought-and-other-threats-drive-losses-globally" sourceLabel="IUCN and TRAFFIC · Asian Rhino Specialist Group" mark="🦏" /><StoryCard date="03 MAR 2025 · INDIA" title="India’s first riverine dolphin estimate" text="A nationwide effort surveyed 28 rivers across eight states, covering more than 8,500 km to inform future conservation." source="https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2107778&lang=2&reg=48" sourceLabel="Prime Minister’s Office · PIB" mark="💧" /></div></section>

    <section className="section wrap closing-cta"><div className="closing-icon"><Leaf size={26} /></div><div><span className="section-kicker">YOUR JOURNEY STARTS HERE</span><h2>The map is alive.<br /><em>Go find out why.</em></h2></div><div className="closing-actions"><button className="btn btn-primary" onClick={() => go('map')}>Open the wild map <MapPin size={16} /></button><button className="text-link" onClick={() => go('quests')}>Browse conservation quests <ArrowRight size={15} /></button></div></section>
  </>
}

function VoxelWorld() {
  return <div className="voxel-scene" aria-label="Illustrated blocky forest landscape" role="img">
    <div className="scene-sky"><span className="scene-sun" /><span className="scene-cloud cloud-one" /><span className="scene-cloud cloud-two" /><span className="scene-star">✦</span></div>
    <div className="mountain mountain-back" /><div className="mountain mountain-front" /><div className="scene-mist" />
    <div className="scene-tree tree-left"><i /><i /><i /><b /></div><div className="scene-tree tree-mid"><i /><i /><i /><b /></div><div className="scene-tree tree-right"><i /><i /><i /><b /></div>
    <div className="block-ground"><span /><span /><span /><span /><span /></div>
    <div className="stream"><i /><i /><i /></div><div className="scene-flower flower-a">✿</div><div className="scene-flower flower-b">✿</div><div className="firefly fly-a">✦</div><div className="firefly fly-b">✦</div>
    <div className="scene-creature creature-one" aria-hidden="true"><i />🐅</div><div className="scene-creature creature-two" aria-hidden="true">🦋</div>
    <div className="scene-coordinate">27°42′N<br />85°19′E</div><div className="scene-explore">✧ &nbsp; HABITAT DISCOVERED</div>
  </div>
}

function Stat({ value, label, icon }: { value: string; label: string; icon: string }) { return <div className="stat-item"><span className="stat-icon">{icon}</span><div><strong>{value}</strong><small>{label}</small></div></div> }
function StoryCard({ date, title, text, source, sourceLabel, mark }: { date: string; title: string; text: string; source: string; sourceLabel: string; mark: string }) {
  return <article className="story-card"><div className="story-card-mark">{mark}</div><span className="story-date">{date}</span><h3>{title}</h3><p>{text}</p><a href={source} target="_blank" rel="noreferrer">{sourceLabel} <ExternalLink size={12} /></a></article>
}
function SectionHead({ kicker, title, text, link, onLink, dark = false }: { kicker: string; title: string; text?: string; link?: string; onLink?: () => void; dark?: boolean }) {
  return <div className={`section-head ${dark ? 'on-dark' : ''}`}><div><span className="section-kicker">{kicker}</span><h2>{title}</h2>{text && <p>{text}</p>}</div>{link && <button className="text-link" onClick={onLink}>{link} <ArrowRight size={16} /></button>}</div>
}

function BiomeCard({ biome, index, onClick }: { biome: Biome; index: number; onClick: () => void }) {
  return <button className={`biome-card ${biome.tone}`} onClick={onClick}>
    <span className="biome-count">0{index + 1} / FIELD ZONE</span><span className="biome-symbol">{biome.icon}</span><span className="biome-visual"><span className="terrain-layer" /><i className="tiny-tree" /><i className="tiny-tree second" /><i className="terrain-rock" /></span><span className="biome-info"><small>{biome.region}</small><strong>{biome.title}</strong><span className="species-teaser">{biome.species.slice(0, 3).join(' · ')}</span></span><span className="biome-enter" aria-hidden="true"><ArrowRight size={18} /></span>
  </button>
}

function BiomesPage({ setBiome }: { setBiome: (biome: Biome) => void }) {
  return <div className="page-wrap wrap"><PageIntro eyebrow="CHOOSE YOUR BIOME" title={<>Seven worlds.<br /><em>One living planet.</em></>} text="Travel through the Indian Subcontinent’s most remarkable ecosystems. Each landscape is home to species found nowhere else." /><div className="biome-grid full-biome-grid">{biomes.map((biome, i) => <BiomeCard key={biome.id} biome={biome} index={i} onClick={() => setBiome(biome)} />)}</div><div className="note-band"><Sprout size={19} /><p><b>Field note:</b> Ecosystems cross political boundaries. The map and species notes distinguish subcontinent-wide ranges from India-specific records.</p></div></div>
}

function PageIntro({ eyebrow, title, text, side }: { eyebrow: string; title: React.ReactNode; text: string; side?: React.ReactNode }) {
  return <div className="page-intro"><div><span className="section-kicker">{eyebrow}</span><h1>{title}</h1><p>{text}</p></div>{side}</div>
}

function BiomePage({ biome, go, discover, back }: { biome: Biome; go: (page: Page) => void; discover: (item: Species) => void; back: () => void }) {
  const inhabitants = biome.species.map(name => species.find(item => item.name === name)).filter((item): item is Species => Boolean(item))
  return <div className={`biome-detail ${biome.tone}`}>
    <div className="wrap biome-detail-wrap"><button className="back-link" onClick={back}><ArrowLeft size={15} /> ALL BIOMES</button><div className="biome-detail-hero"><div className="biome-detail-art">{biome.icon}<span className="detail-art-caption">BIOME / {biome.id.toUpperCase()}</span><span className="detail-art-stamp">FIELD<br />ZONE<br />0{biomes.indexOf(biome) + 1}</span></div><div className="biome-detail-copy"><span className="section-kicker">{biome.region}</span><h1>{biome.title}</h1><p>{biome.intro}</p><div className="hero-actions"><button className="btn btn-primary" onClick={() => go('species')}><Search size={16} /> Browse its species</button><button className="btn btn-quiet" onClick={() => go('map')}><MapPin size={16} /> Find on map</button></div></div></div>
      <div className="biome-detail-columns"><div><span className="section-kicker">SPECIES IN THIS LANDSCAPE</span><h2>Who calls this place home?</h2><div className="species-row compact-row">{inhabitants.length ? inhabitants.map((item, i) => <SpeciesCard key={item.name} item={item} compact onClick={() => discover(item)} index={i} />) : <p className="empty-note">Species profiles for this biome are being added to the field guide.</p>}</div><div className="name-cloud">{biome.species.map(name => <span key={name}>{name}</span>)}</div></div><div className="threats-panel"><span className="section-kicker"><Shield size={14} /> FIELD PRESSURES</span><h3>What needs protecting?</h3><ul>{biome.threats.map(threat => <li key={threat}>{threat}</li>)}</ul><div className="action-note"><strong>Field action</strong><p>{biome.action}</p></div></div></div>
    </div>
  </div>
}

function SpeciesPage({ query, setQuery, kind, setKind, status, setStatus, filtered, discover }: { query: string; setQuery: (value: string) => void; kind: string; setKind: (value: string) => void; status: string; setStatus: (value: string) => void; filtered: Species[]; discover: (item: Species) => void }) {
  return <div className="page-wrap wrap"><PageIntro eyebrow="THE WILDCRAFT FIELD GUIDE" title={<>Small worlds.<br /><em>Big stories.</em></>} text="Search a living catalogue of the plants and animals shaping the Indian Subcontinent. Open a field card to see habitat, threats and source notes." side={<div className="guide-count"><strong>{String(species.length).padStart(2, '0')}</strong><span>CURATED<br />FIELD NOTES</span></div>} />
    <div className="guide-toolbar"><label className="search-box"><Search size={17} /><input type="search" placeholder="Search species, place, or scientific name…" value={query} onChange={event => setQuery(event.target.value)} aria-label="Search species" /></label><label className="select-box"><span>GROUP</span><select value={kind} onChange={event => setKind(event.target.value)} aria-label="Filter by group">{kindOptions.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={14} /></label><label className="select-box"><span>STATUS</span><select value={status} onChange={event => setStatus(event.target.value)} aria-label="Filter by status">{statusOptions.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={14} /></label></div>
    <div className="results-line"><span>{filtered.length} FIELD {filtered.length === 1 ? 'NOTE' : 'NOTES'}</span><span>STATUS SCOPE AND SOURCE ARE SHOWN IN EACH PROFILE</span></div>
    {filtered.length ? <div className="species-grid">{filtered.map((item, index) => <SpeciesCard key={item.name} item={item} onClick={() => discover(item)} index={index} discovered={false} />)}</div> : <div className="empty-state"><Search size={24} /><h3>No field notes found.</h3><p>Try another name or clear a filter.</p><button className="text-link" onClick={() => { setQuery(''); setKind('All life'); setStatus('All statuses') }}>Reset filters <ArrowRight size={15} /></button></div>}
    <div className="source-note"><BookOpen size={17} /><div><strong>Reading conservation status</strong><p>Categories reflect extinction risk, not how “common” an animal seems locally. IUCN assessments are global unless marked otherwise. Profiles identify broader parent-taxon assessments and non-IUCN sources. Population figures include their source year. Each card links to its source record; opened on 16 Nov 2026.</p></div><a href="https://nrl.iucnredlist.org/about/faqs" target="_blank" rel="noreferrer">How IUCN works <ExternalLink size={13} /></a></div>
  </div>
}

const statusClass = (status: Species['status']) => status.toLowerCase().replaceAll(' ', '-')
function SpeciesCard({ item, onClick, compact = false, index = 0, discovered = false }: { item: Species; onClick: () => void; compact?: boolean; index?: number; discovered?: boolean }) {
  return <motion.button className={`species-card ${compact ? 'species-compact' : ''}`} onClick={onClick} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * .035, .28) }}>
    <span className={`species-art art-${item.kind.toLowerCase()} art-${index % 5}`}><span className="art-grid" /><span className="art-emoji" aria-hidden="true">{item.symbol}</span><span className="art-index">SPECIMEN / {String(index + 1).padStart(2, '0')}</span>{discovered && <span className="discovered-stamp"><BadgeCheck size={13} /> LOGGED</span>}</span>
    <span className="species-info"><span className="species-tagline">{item.kind} <span>·</span> {item.biome}</span><strong>{item.name}</strong><i>{item.scientific}</i><span className={`status-tag ${statusClass(item.status)}`}><span />{item.status}</span></span><span className="species-arrow"><ArrowRight size={16} /></span>
  </motion.button>
}

function SpeciesModal({ creature, close }: { creature: Species; close: () => void }) {
  useEffect(() => { const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey) }, [close])
  return <div className="modal-scrim" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) close() }}><section className="species-modal" role="dialog" aria-modal="true" aria-labelledby="species-modal-title"><button className="modal-close" onClick={close} aria-label="Close species profile"><X /></button><div className={`modal-art art-${creature.kind.toLowerCase()}`}><span>{creature.symbol}</span><small>WILDCRAFT / FIELD SPECIMEN</small></div><div className="modal-content"><span className="section-kicker">{creature.kind} · {creature.biome}</span><h2 id="species-modal-title">{creature.name}</h2><p className="scientific-name">{creature.scientific}</p><div className={`status-tag ${statusClass(creature.status)}`}><span />{creature.status === 'Not Evaluated' ? 'Not evaluated' : `IUCN: ${creature.status}`}</div>{creature.statusContext && <p className="status-context">{creature.statusContext}</p>}<div className="profile-facts"><Fact title="Range" text={creature.range} /><Fact title="Habitat" text={creature.habitat} /><Fact title="Diet / ecology" text={creature.diet} />{creature.ecology && <Fact title="Ecological role" text={creature.ecology} />}{creature.population && <Fact title="Population" text={creature.population} />}<Fact title="Field fact" text={creature.fact} /></div><div className="profile-two"><div><b>KEY THREATS</b><ul>{creature.threats.map(threat => <li key={threat}>{threat}</li>)}</ul></div><div><b>WHAT HELPS</b><p>{creature.conservation}</p></div></div><div className="source-citation"><BookOpen size={15} /><div><b>SOURCE & DATE</b><p>{creature.sourceLabel}. Checked 16 Nov 2026. Population figures include the assessment year shown with each estimate.</p><a href={creature.source} target="_blank" rel="noreferrer">Open source record <ExternalLink size={12} /></a></div></div></div></section></div>
}
function Fact({ title, text }: { title: string; text: string }) { return <div><b>{title.toUpperCase()}</b><p>{text}</p></div> }

function FloraPage({ discover }: { discover: (item: Species) => void }) {
  const plants = species.filter(item => item.kind === 'Plant')
  const forestFinds = ['Khejri tree', 'Neelakurinji', 'Khasi pitcher plant'].map(name => plants.find(item => item.name === name)).filter((item): item is Species => Boolean(item))
  return <div className="page-wrap wrap"><PageIntro eyebrow="FLORA / LIVING ARCHIVE" title={<>Rooted in place.<br /><em>Vital to everything.</em></>} text="Plants build the habitats that hold biodiversity together. Explore native trees and remarkable plants, from Himalayan yew to insect-catching pitchers." side={<div className="flora-illustration">🌱<span>GROW<br />WILD</span></div>} />
    <div className="flora-note"><span className="flora-note-icon">✳</span><div><b>A virtual forest, one plant at a time.</b><p>Browse species profiles, discover their habitat and learn what protects the living ground beneath us.</p></div><span className="flora-note-count">{plants.length} PLANT NOTES</span></div>
    <div className="plant-feature"><div className="plant-feature-art" role="group" aria-label="Virtual forest discovery scene"><span>🌳</span><i className="plant-ring ring-one" /><i className="plant-ring ring-two" />{forestFinds.map((plant, index) => <button className={`plant-discovery-node plant-node-${index}`} key={plant.name} onClick={() => discover(plant)} aria-label={`Discover ${plant.name}`}><i>{plant.symbol}</i><span>{plant.name}</span></button>)}<small>CLICK A PLANT TO OPEN FIELD NOTES</small></div><div><span className="section-kicker">FLORA FIELD STUDY / 01</span><h2>Plants are habitat makers.</h2><p>From mangrove roots that shelter young fish to yew branches that shade mountain slopes, native flora supports layers of life. Protecting a species often means protecting the place and relationships it depends on.</p><button className="text-link" onClick={() => discover(plants[0])}>Meet a plant species <ArrowRight size={15} /></button></div></div>
    <div className="species-grid flora-grid">{plants.map((item, index) => <SpeciesCard key={item.name} item={item} index={index} onClick={() => discover(item)} />)}</div>
    <div className="note-band"><Sprout size={19} /><p><b>Plant status note:</b> Taxonomic names and status can differ across assessments. The Himalayan yew has had differing assessments across sources; open each linked record for its scope and date.</p></div>
  </div>
}

function QuestsPage({ progress, startMission, go }: { progress: Progress; startMission: (mission: (typeof missions)[number]) => void; go: (page: Page) => void }) {
  return <div className="page-wrap wrap"><PageIntro eyebrow="CONSERVATION QUESTS" title={<>Learn by doing.<br /><em>Leave a lighter footprint.</em></>} text="Short field missions turn ecological ideas into choices you can practice. Earn XP and collect badges as you explore." side={<PlayerLevel xp={progress.xp} />} />
    <div className="quest-progress"><div><Trophy size={18} /><span>{progress.completed.length} / {missions.length} MISSIONS COMPLETE</span></div><div className="progress-track"><i style={{ width: `${(progress.completed.length / missions.length) * 100}%` }} /></div><span>{progress.xp} XP</span></div>
    <div className="quest-grid">{missions.map((mission, index) => { const done = progress.completed.includes(mission.id); return <article className={`quest-card ${done ? 'quest-done' : ''}`} key={mission.id}><div className="quest-card-top"><span className="quest-icon">{mission.icon}</span><span className="quest-tag">{mission.biome.toUpperCase()} / MISSION 0{index + 1}</span>{done && <BadgeCheck className="done-check" size={19} />}</div><h3>{mission.title}</h3><p>{mission.description}</p><div className="quest-reward"><span><Trophy size={14} /> {mission.badge}</span><b>+{mission.reward} XP</b></div><button className={`btn ${done ? 'btn-completed' : 'btn-primary'}`} onClick={() => startMission(mission)}>{done ? 'Replay mission' : 'Begin mission'} <ArrowRight size={15} /></button></article> })}</div>
    <div className="quest-footer"><div className="quest-footer-emblem"><Shield /></div><div><b>Progress stays with you.</b><p>Wildcraft saves guest XP, discoveries and badges in this browser. No account needed.</p></div><button className="text-link" onClick={() => go('profile')}>View player profile <ArrowRight size={15} /></button></div>
  </div>
}

function PlayerLevel({ xp }: { xp: number }) { return <div className="player-level-card"><span className="level-avatar">✦</span><div><small>PLAYER LEVEL {String(levelFor(xp)).padStart(2, '0')}</small><strong>{xp} XP</strong><div className="level-track"><i style={{ width: `${levelProgress(xp) / 2.5}%` }} /></div><em>{250 - levelProgress(xp)} XP to next level</em></div></div> }

function QuizPage({ currentMission, quizList, quizIndex, answer, answerQuestion, nextQuestion, roundDone, roundScore, progress, go }: { currentMission: (typeof missions)[number] | null; quizList: Question[]; quizIndex: number; answer: number | null; answerQuestion: (choice: number) => void; nextQuestion: () => void; roundDone: boolean; roundScore: number; progress: Progress; go: (page: Page) => void }) {
  const current = quizList[quizIndex]
  if (roundDone) return <div className="page-wrap wrap quiz-wrap"><div className="quiz-result"><div className="result-emblem">{currentMission ? '🏆' : '✳'}</div><span className="section-kicker">{currentMission ? 'MISSION COMPLETE' : 'FIELD QUIZ COMPLETE'}</span><h1>{roundScore} <small>/ {quizList.length}</small></h1><p>{roundScore === quizList.length ? 'Flawless fieldwork. Your ecosystem knowledge is growing.' : 'Nice work, explorer. Every new question makes the next choice easier.'}</p>{currentMission && <div className="badge-earned"><Trophy size={17} /> BADGE UNLOCKED · {currentMission.badge}</div>}<div className="result-xp">+{roundScore * 25 + (currentMission && !progress.completed.includes(currentMission.id) ? currentMission.reward : 0)} XP</div><div className="hero-actions"><button className="btn btn-primary" onClick={() => go(currentMission ? 'quests' : 'learn')}>Back to {currentMission ? 'quests' : 'learning'} <ArrowRight size={15} /></button><button className="btn btn-quiet" onClick={() => go('profile')}>View player profile</button></div></div></div>
  return <div className="page-wrap wrap quiz-wrap"><button className="back-link" onClick={() => go(currentMission ? 'quests' : 'learn')}><ArrowLeft size={15} /> EXIT CHALLENGE</button><div className="quiz-panel"><div className="quiz-head"><div><span className="section-kicker">{currentMission ? currentMission.title.toUpperCase() : 'WILDLIFE KNOWLEDGE CHECK'}</span><h1>{currentMission ? currentMission.icon : '✳'} <span>Field challenge</span></h1></div><span className="quiz-counter">{String(quizIndex + 1).padStart(2, '0')} <i>/</i> {String(quizList.length).padStart(2, '0')}</span></div><div className="quiz-track"><i style={{ width: `${((quizIndex + 1) / quizList.length) * 100}%` }} /></div><div className="quiz-question"><small>FIELD QUESTION {String(quizIndex + 1).padStart(2, '0')}</small><h2>{current.prompt}</h2></div><div className="answer-list">{current.answers.map((choice, index) => <button key={choice} disabled={answer !== null} onClick={() => answerQuestion(index)} className={`answer-option ${answer === index ? (index === current.correct ? 'correct' : 'wrong') : answer !== null && index === current.correct ? 'correct' : ''}`}><span className="answer-key">{String.fromCharCode(65 + index)}</span>{choice}{answer === index && <span className="answer-mark">{index === current.correct ? '✓' : '×'}</span>}</button>)}</div>{answer !== null && <div className={`feedback ${answer === current.correct ? 'feedback-correct' : ''}`}><strong>{answer === current.correct ? 'That’s right!' : 'Not quite.'}</strong><p>{current.explanation}</p><button className="btn btn-primary" onClick={nextQuestion}>{quizIndex < quizList.length - 1 ? 'Next question' : 'Finish challenge'} <ArrowRight size={15} /></button></div>}</div><p className="quiz-hint"><Sparkles size={14} /> No timer. Take a moment to think it through.</p></div>
}

const lessons = [
  { icon: '🌐', title: 'Biodiversity basics', short: 'Life at every scale.', body: 'Biodiversity describes variety in life: genetic differences within species, the range of species, and the ecosystems they form. Rich biodiversity helps sustain food webs, pollination, clean water and resilient landscapes.' },
  { icon: '🕸️', title: 'Food webs & connections', short: 'Nothing lives alone.', body: 'A food web shows how energy and nutrients move among organisms. When a species declines, its effects can travel through its food web. Healthy ecosystems need many interacting species, not just one flagship animal.' },
  { icon: '🌱', title: 'Habitat change', short: 'A home is more than a place.', body: 'Habitat loss and fragmentation can shrink the resources a population relies on and isolate groups. Protecting a connected landscape can support movement, feeding and breeding over time.' },
  { icon: '🌡️', title: 'Climate & ecosystems', short: 'A changing climate reshapes life.', body: 'Climate shifts can change temperature, rainfall, seasonal timing and sea levels. Species may move, adapt or decline, while climate pressure often combines with habitat loss and other local threats.' },
  { icon: '🛡️', title: 'Conservation in action', short: 'People make recovery possible.', body: 'Effective conservation combines evidence, habitat protection, law enforcement and local knowledge. Community stewardship and long-term monitoring make it possible to learn what is working.' },
  { icon: '⚖️', title: 'Illegal wildlife trade', short: 'Trade can empty wild landscapes.', body: 'Illegal capture and trade can remove animals and plants from the ecosystems that sustain them. Law enforcement, safer livelihoods, demand reduction and community reporting all play a role in reducing pressure.' },
  { icon: '🌿', title: 'Conservation success stories', short: 'Recovery takes patient work.', body: 'Conservation gains come from sustained habitat protection, careful monitoring, enforcement and local leadership. Long-term evidence helps teams learn which actions support recovery and where more work is needed.' },
]
function LearnPage({ openLesson, setOpenLesson, startQuiz }: { openLesson: number | null; setOpenLesson: (index: number | null) => void; startQuiz: () => void }) {
  return <div className="page-wrap wrap"><PageIntro eyebrow="FIELD SCHOOL" title={<>Understand the web.<br /><em>Change the story.</em></>} text="Short, clear lessons about the systems that support life. Then put your learning to the test." side={<div className="learn-stamp"><BookOpen size={24} /><span>LEARN<br />BY EXPLORING</span></div>} />
    <div className="lesson-layout"><div className="lesson-list">{lessons.map((lesson, index) => <article className={`lesson-card ${openLesson === index ? 'lesson-open' : ''}`} key={lesson.title}><button onClick={() => setOpenLesson(openLesson === index ? null : index)} aria-expanded={openLesson === index}><span className="lesson-number">0{index + 1}</span><span className="lesson-icon">{lesson.icon}</span><span className="lesson-titles"><b>{lesson.title}</b><small>{lesson.short}</small></span><ChevronDown size={17} /></button>{openLesson === index && <div className="lesson-body"><p>{lesson.body}</p><span>FIELD SCHOOL / NOTE 0{index + 1}</span></div>}</article>)}</div><aside className="learn-quiz-card"><div className="learn-quiz-icon">?</div><span className="section-kicker">CHECK YOUR FIELD NOTES</span><h2>Ready for a quick quiz?</h2><p>{questions.length} shuffled questions. Helpful explanations. A little XP for each correct answer.</p><div className="quiz-mini-stats"><span>{String(questions.length).padStart(2, '0')} QUESTIONS</span><span>+25 XP / RIGHT ANSWER</span></div><button className="btn btn-primary" onClick={startQuiz}>Start the quiz <ArrowRight size={15} /></button></aside></div>
    <div className="learning-sources"><b>KEEP EXPLORING</b><a href="https://nrl.iucnredlist.org/" target="_blank" rel="noreferrer">IUCN Red List <ExternalLink size={12} /></a><a href="https://www.wii.gov.in/" target="_blank" rel="noreferrer">Wildlife Institute of India <ExternalLink size={12} /></a><a href="https://bsi.gov.in/" target="_blank" rel="noreferrer">Botanical Survey of India <ExternalLink size={12} /></a></div>
  </div>
}

function ProfilePage({ progress, playerInput, setPlayerInput, savePlayer, discover }: { progress: Progress; playerInput: string; setPlayerInput: (value: string) => void; savePlayer: () => void; discover: (item: Species) => void }) {
  const allBadges = ['Wildlife Explorer', 'Guardian of the Himalayas', 'Grassland Guardian', 'Mangrove Keeper', 'Rainforest Ranger', 'River Guardian', 'Forest Guardian']
  return <div className="page-wrap wrap"><PageIntro eyebrow="YOUR FIELD JOURNAL" title={<>Keep your<br /><em>discoveries close.</em></>} text="Your exploration progress lives in this browser. No sign-in needed." side={<PlayerLevel xp={progress.xp} />} />
    <div className="profile-dashboard"><section className="profile-main"><div className="profile-banner"><div className="profile-big-avatar">{progress.player.slice(0, 1).toUpperCase()}</div><div><span className="section-kicker">PLAYER / GUEST EXPLORER</span><h2>{progress.player}</h2><p>Curious observer of the wild.</p></div><span className="profile-rank">LEVEL {String(levelFor(progress.xp)).padStart(2, '0')}</span></div><div className="rename-player"><label htmlFor="player-name">CHANGE DISPLAY NAME</label><div><input id="player-name" maxLength={20} value={playerInput} onChange={event => setPlayerInput(event.target.value)} placeholder="Pick a field name" onKeyDown={event => { if (event.key === 'Enter') savePlayer() }} /><button className="btn btn-dark" onClick={savePlayer}>Save name</button></div></div>
      <div className="profile-metrics"><div><small>EXPERIENCE</small><strong>{progress.xp}<i> XP</i></strong></div><div><small>MISSIONS</small><strong>{progress.completed.length}<i> / {missions.length}</i></strong></div><div><small>SPECIES FOUND</small><strong>{progress.discovered.length}<i> / {species.length}</i></strong></div><div><small>QUIZ ANSWERS</small><strong>{progress.quizScore}<i> correct</i></strong></div></div>
      <div className="journal-section"><span className="section-kicker">RECENT DISCOVERIES</span>{progress.discovered.length ? <div className="discovery-list">{progress.discovered.map(name => { const item = species.find(creature => creature.name === name); return item ? <button key={name} onClick={() => discover(item)}><span>{item.symbol}</span><span><b>{item.name}</b><i>{item.scientific}</i></span><ArrowRight size={15} /></button> : null })}</div> : <div className="journal-empty"><Compass size={20} /><span>No field notes logged yet. Open a species card and add your first discovery.</span></div>}</div>
    </section><aside className="badges-panel"><span className="section-kicker"><Trophy size={14} /> FIELD BADGES</span><h3>Every small step counts.</h3><div className="badge-list">{allBadges.map((badge, index) => { const earned = progress.badges.includes(badge) || (badge === 'Wildlife Explorer' && progress.discovered.length > 0); return <div className={earned ? 'badge earned' : 'badge'} key={badge}><span>{['🧭', '❄️', '🌾', '🌊', '🌿', '💧', '🌳'][index]}</span><div><b>{badge}</b><small>{earned ? 'UNLOCKED' : 'LOCKED · COMPLETE A QUEST'}</small></div>{earned && <BadgeCheck size={15} />}</div> })}</div><p className="privacy-note">Progress is stored locally in this browser and is not synced to a server.</p></aside></div>
  </div>
}

function Footer({ go }: { go: (page: Page) => void }) {
  return <footer className="site-footer"><div className="wrap footer-top"><div className="footer-brand"><span className="brand-mark"><i /><i /><i /><i /></span><div><b>WILDCRAFT</b><small>EXPLORE. DISCOVER. PROTECT.</small></div></div><p>A playful field guide to the biodiversity of the Indian Subcontinent. Built for curious explorers, young and old.</p><div className="footer-links"><button onClick={() => go('species')}>Field guide</button><button onClick={() => go('quests')}>Conservation quests</button><button onClick={() => go('learn')}>Learning sources</button><a href="https://github.com/" target="_blank" rel="noreferrer">GitHub <ExternalLink size={12} /></a></div></div><div className="wrap footer-bottom"><span>© 2026 WILDCRAFT · AN EDUCATIONAL EXPLORATION PROJECT</span><span>MADE WITH CURIOSITY <span className="footer-heart">✳</span> FOR THE LIVING WORLD</span></div></footer>
}

export default App
