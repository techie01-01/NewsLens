import type { FeedItem } from "@/lib/rss";

/**
 * Offline fallback corpus.
 *
 * If the live RSS feeds are unreachable (air-gapped laptop, campus proxy, rate limit),
 * the ingest job falls back to this hand-written sample corpus so that clustering,
 * summarisation and ranking can still be demonstrated end to end.
 * Dates are relative to "now" so freshness scoring behaves realistically.
 */

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

interface Seed {
  topic: string;
  source: string;
  title: string;
  body: string;
  ageHours: number;
}

const SEEDS: Seed[] = [
  {
    topic: "Artificial Intelligence",
    source: "sample:tech-daily",
    title: "Frontier AI labs agree shared safety evaluations for reasoning models",
    body: "Three of the largest artificial intelligence laboratories announced a common set of pre-deployment safety evaluations for reasoning models, covering chemical and biological misuse, autonomous cyber intrusion and long-horizon planning. The agreement follows two years of fragmented voluntary commitments and pressure from regulators in Brussels and Washington. Under the new protocol, an independent evaluation provider will run red-team exercises before a model above a compute threshold is released to the public. Researchers cautioned that the framework has no enforcement mechanism and no penalty for a lab that ships a model without passing. A joint technical report describing the evaluation harness will be published next month, including the scoring rubric used for each capability category.",
    ageHours: 3,
  },
  {
    topic: "Artificial Intelligence",
    source: "sample:tech-daily",
    title: "Enterprise chatbot spending doubles as agents move into back-office workflows",
    body: "Spending on enterprise generative AI assistants more than doubled year on year, according to a new analyst survey of 900 chief information officers, as chatbots graduate from helpdesk toys to agents that touch invoicing, claims and procurement. The median deployment now connects a large language model to at least four internal systems through retrieval pipelines and tool-calling interfaces. Failure rates remain the biggest obstacle: respondents said roughly one in six automated tasks still needs a human to finish it. Vendors are increasingly selling outcome-based pricing rather than per-seat licences, shifting risk onto the model provider. Several buyers said the deciding factor was not model quality but the operational tooling around evaluation, logging and rollback.",
    ageHours: 9,
  },
  {
    topic: "Artificial Intelligence",
    source: "sample:research-wire",
    title: "New retrieval method cuts hallucination in long-document question answering",
    body: "A research team published a retrieval technique that grounds long-document question answering in verifiable passages, cutting unsupported claims by nearly half in their benchmark suite. Instead of retrieving fixed-size chunks, the method segments documents into semantically coherent spans and scores them against the query with a lightweight cross-encoder. The authors report that the improvement holds across legal, medical and financial corpora, where a single fabricated citation carries outsized consequences. Independent reviewers noted the benchmark is small and that the latency overhead of span scoring could be prohibitive at web scale. Code and the evaluation harness have been released under a permissive licence.",
    ageHours: 26,
  },
  {
    topic: "Artificial Intelligence",
    source: "sample:research-wire",
    title: "Chip export rules push AI labs toward inference-efficient model designs",
    body: "Export controls on advanced accelerators are reshaping how models are designed, with several laboratories now optimising for inference cost rather than raw parameter count. Distillation, mixture-of-experts routing and aggressive quantisation have moved from research curiosities to production requirements. One lab reported serving the same workload on a third of the hardware after switching to a sparse architecture. Analysts argue the shift may narrow the capability gap between well-funded and mid-tier providers. Semiconductor suppliers are responding with memory-bandwidth improvements, since inference is now bottlenecked by data movement rather than arithmetic throughput.",
    ageHours: 40,
  },
  {
    topic: "Climate & Environment",
    source: "sample:climate-desk",
    title: "Global carbon emissions from energy hit record despite renewable surge",
    body: "Energy-related carbon dioxide emissions reached a record high last year even as solar and wind installations broke their own records, according to a new assessment from an international research consortium. The report attributes the increase to coal-fired generation in fast-growing economies and to a rebound in aviation and shipping fuel use. Renewable capacity additions covered roughly eighty percent of new electricity demand, but not the growth in absolute consumption. Authors stressed that emissions intensity per unit of GDP continues to fall in most regions, which they describe as evidence that decoupling is possible but too slow. The consortium called for grid storage investment and permitting reform, warning that transmission bottlenecks now idle completed wind farms.",
    ageHours: 5,
  },
  {
    topic: "Climate & Environment",
    source: "sample:climate-desk",
    title: "Record ocean heat content drives early coral bleaching across the Pacific",
    body: "Ocean heat content hit its highest recorded level for the third consecutive year, and monitoring networks report early-season coral bleaching across large parts of the central Pacific. Surface temperatures in several reef systems ran more than one and a half degrees above the seasonal norm for over eight weeks. Marine biologists said bleaching does not mean death, but repeated events leave colonies too weakened to reproduce. Reef-dependent fisheries support hundreds of millions of people, and the economic exposure is concentrated in island states that contributed least to warming. Researchers are trialling shaded nurseries and heat-tolerant strain transplantation, though both remain far too small to matter at reef scale.",
    ageHours: 17,
  },
  {
    topic: "Climate & Environment",
    source: "sample:global-wire",
    title: "Flood defence funding stalled as insurers retreat from high-risk regions",
    body: "Legislation that would fund large-scale flood defences stalled in committee this week as insurers continue withdrawing coverage from high-risk coastal and riverine regions. Municipalities in three states report that premiums have tripled since the last major flood, and some homeowners can no longer obtain policies at any price. Lawmakers backing the bill argued that public disaster spending now exceeds the cost of prevention by a wide margin. Opponents questioned the financing mechanism, which relies on a levy on property transactions. The federal agency responsible estimates that a third of planned schemes will be unfunded by the end of the decade unless the bill advances.",
    ageHours: 33,
  },
  {
    topic: "Geopolitics & Conflict",
    source: "sample:global-wire",
    title: "Ceasefire monitors report falling violations in contested border region",
    body: "International monitors recorded the lowest number of ceasefire violations in the contested border region since hostilities intensified, though they warned the trend is fragile. Shelling incidents fell by two thirds over the reporting period, and humanitarian convoys reached three towns that had been cut off for months. Diplomats credited back-channel negotiations brokered by two regional powers, which produced a prisoner exchange and a partial troop disengagement. Field commanders on both sides remain mobilised, and monitors say heavy weaponry has been relocated rather than withdrawn. Aid agencies estimate that more than a million people still depend on food convoys to survive the winter.",
    ageHours: 7,
  },
  {
    topic: "Geopolitics & Conflict",
    source: "sample:global-wire",
    title: "Naval escorts expand in the strait as shipping insurers raise war-risk premiums",
    body: "A multinational naval escort mission expanded its patrols in the strait after two more commercial vessels were struck by drones, prompting shipping insurers to raise war-risk premiums sharply. Container operators have increasingly rerouted around the cape, adding ten to fourteen days and lifting freight rates on Asia-Europe lanes. The mission now covers tanker traffic as well as container ships, and several flag states have committed additional frigates. Military officials said interdiction is expensive and asymmetric: a two-million-dollar interceptor missile is used against a twenty-thousand-dollar drone. Port authorities warned that congestion at alternative hubs could persist for months even if attacks stop tomorrow.",
    ageHours: 14,
  },
  {
    topic: "Geopolitics & Conflict",
    source: "sample:global-wire",
    title: "Sanctions package targets dual-use exports and shadow tanker fleet",
    body: "A new sanctions package focuses on dual-use exports and the shadow tanker fleet that has carried the bulk of sanctioned crude over the past two years. The measures add more than a hundred entities across five jurisdictions to restricted lists and tighten rules on transshipment through free-trade zones. Enforcement officials acknowledged that previous rounds were undermined by re-invoicing and ship-to-ship transfers in open water. Industry groups said compliance costs will rise significantly for mid-sized freight forwarders. Economists expect only a modest effect on export volumes, but a meaningful one on margins, since insurance and financing are now harder to obtain.",
    ageHours: 30,
  },
  {
    topic: "Business & Markets",
    source: "sample:market-watch",
    title: "Central bank holds rates as inflation cools toward the two percent target",
    body: "The central bank held its benchmark rate steady, citing continued progress on inflation while warning that services price growth remains sticky. Headline inflation fell to just above the two percent target, but the trimmed-mean measure that officials prefer has moved sideways for three months. Two members of the committee dissented in favour of an immediate cut, arguing that labour market slack is building faster than forecast. Bond markets pushed back expectations for the first reduction to the middle of next year. The governor said policy would remain restrictive until the committee has several consecutive readings confirming the disinflation trend, and reiterated that the path is data-dependent rather than preset.",
    ageHours: 6,
  },
  {
    topic: "Business & Markets",
    source: "sample:market-watch",
    title: "Tariff threat rattles automakers as suppliers race to reshore production",
    body: "Shares of major automakers fell after a fresh tariff threat on imported vehicles and components, with suppliers warning that retooling cannot happen inside a single model year. Roughly a fifth of parts in a typical assembled vehicle still crosses a border at least twice during production. Executives said a sustained levy would add thousands to the sticker price of an average car and compress already thin margins on entry-level models. Two suppliers announced accelerated investment in domestic casting and stamping capacity, though both said the plants will not be operational for three years. Trade lawyers noted that exemptions for electric drivetrains remain unresolved and could determine whether the tariffs bite at all.",
    ageHours: 12,
  },
  {
    topic: "Business & Markets",
    source: "sample:market-watch",
    title: "Earnings season beats forecasts but guidance points to cautious hiring",
    body: "A majority of large listed companies beat quarterly earnings forecasts, yet aggregate guidance implies a hiring freeze across much of the non-financial economy. Executives repeatedly cited input costs and policy uncertainty rather than demand weakness as the reason for restraint. Capital expenditure plans were revised upward for data centres and grid equipment and downward for office build-outs. Analysts described the pattern as a barbell economy, with investment concentrated in a handful of infrastructure themes. Employment data released the same week showed vacancies falling for the fourth consecutive month while layoff announcements remained historically low.",
    ageHours: 22,
  },
  {
    topic: "Health & Medicine",
    source: "sample:health-journal",
    title: "Trial finds weekly injection halves progression in early metabolic disease",
    body: "A phase three trial reported that a weekly injection slowed progression of early-stage metabolic disease by roughly half compared with placebo over eighteen months. The drug works on incretin pathways and was previously approved only for diabetes management, so the result expands a fast-growing therapeutic class. About one in nine participants stopped treatment because of gastrointestinal side effects, a rate similar to earlier studies. Regulators are expected to review the data next year, and payers are already modelling the budget impact of treating pre-symptomatic patients. Independent clinicians cautioned that lifestyle intervention arms were underpowered, leaving open how much of the benefit is pharmacological.",
    ageHours: 11,
  },
  {
    topic: "Health & Medicine",
    source: "sample:health-journal",
    title: "Hospitals report antibiotic resistance rising faster than new drug approvals",
    body: "A surveillance network covering more than four hundred hospitals found that resistance to last-resort antibiotics rose faster over the past five years than any new agent reached the market. Gram-negative infections in intensive care units are now resistant to at least one first-line drug in a third of cases. The report attributes the trend to overuse in outpatient prescribing and to inadequate infection control in understaffed wards. Pharmaceutical pipelines remain thin because antibiotic economics reward stewardship, which suppresses sales volume. Public health officials are pushing subscription-style payment models that decouple revenue from the number of doses dispensed.",
    ageHours: 28,
  },
  {
    topic: "Health & Medicine",
    source: "sample:health-journal",
    title: "Mental health waiting lists shrink after task-sharing pilot expands",
    body: "A task-sharing pilot that trains primary care nurses to deliver structured psychological interventions cut median waiting times for common mental health conditions from eleven weeks to four. The programme now operates in sixty clinics and reports outcomes comparable to specialist-led care for mild to moderate depression and anxiety. Specialist psychiatrists were redeployed to complex cases, which improved their throughput as well. Critics warned that the model depends on continued supervision hours, which were funded only through the end of the fiscal year. Patient surveys showed high satisfaction, with the most frequently cited benefit being the ability to receive care close to home.",
    ageHours: 45,
  },
  {
    topic: "Science & Space",
    source: "sample:science-now",
    title: "Telescope detects water vapour in the atmosphere of a temperate exoplanet",
    body: "Astronomers using an orbiting infrared telescope reported a detection of water vapour in the atmosphere of a rocky planet in its star's habitable zone. The signal comes from transmission spectroscopy during four transits and has a confidence level that the team describes as strong but not definitive. Clouds and haze make interpretation difficult, and an alternative explanation involving sulphur dioxide has not been ruled out. If confirmed, it would be the first evidence of water on a temperate world small enough to have a solid surface. Follow-up observations are scheduled for the next observing cycle and will target carbon dioxide and methane in the same spectrum.",
    ageHours: 15,
  },
  {
    topic: "Science & Space",
    source: "sample:science-now",
    title: "Reusable upper stage completes first orbital refuelling demonstration",
    body: "A launch company completed the first orbital refuelling demonstration between two reusable stages, transferring several tonnes of cryogenic propellant over roughly ninety minutes. The test is a prerequisite for crewed lunar missions and for any architecture that assembles vehicles in orbit rather than launching them intact. Engineers said the hardest problem was managing boil-off and pressure equalisation in microgravity, not the plumbing itself. Two further demonstrations are planned before the technique is certified for crew. Analysts noted that the cost curve of launch depends less on the rocket than on how many times the propellant depots can be reused.",
    ageHours: 36,
  },
  {
    topic: "Science & Space",
    source: "sample:science-now",
    title: "Quantum processor demonstrates error correction below the break-even threshold",
    body: "A quantum computing team published results showing a logical qubit whose error rate improves as more physical qubits are added, crossing the break-even threshold that has defined the field for a decade. The device used a surface code on several dozen superconducting qubits and maintained coherence for more than a hundred logical cycles. Scaling to a fault-tolerant machine will still require orders of magnitude more qubits and faster control electronics. Competing approaches using trapped ions and neutral atoms reported similar trends this year, suggesting the bottleneck is engineering rather than physics. The authors released their calibration data so other groups can reproduce the noise model.",
    ageHours: 52,
  },
  {
    topic: "Cybersecurity & Privacy",
    source: "sample:security-wire",
    title: "Ransomware group leaks payroll data after hospital network refuses to pay",
    body: "A ransomware affiliate leaked payroll and patient scheduling records from a regional hospital network after the operator refused to pay a seven-figure demand. Investigators said the intrusion began with a phishing email to a third-party billing contractor whose credentials granted access to the virtual desktop environment. Clinical systems were offline for six days and elective procedures were postponed, though the trust said emergency care was unaffected. The leak appears partial, and the group has threatened a second release. Regulators opened an inquiry into whether the network met mandatory breach-notification deadlines and whether the contractor had been audited in the past two years.",
    ageHours: 8,
  },
  {
    topic: "Cybersecurity & Privacy",
    source: "sample:security-wire",
    title: "Unpatched router flaw exploited to build a silent botnet of home devices",
    body: "Security researchers disclosed a vulnerability in a widely deployed home router firmware that has been exploited to assemble a botnet estimated at several hundred thousand devices. The flaw sits in the remote administration interface, which many internet service providers leave enabled by default. Traffic analysis shows the botnet is currently used for credential stuffing rather than distributed denial-of-service attacks, which makes it harder to detect. A vendor patch exists but reaches customers only through carrier firmware updates, which can lag by months. National cyber agencies published detection signatures and urged users to disable remote administration and change default credentials.",
    ageHours: 20,
  },
  {
    topic: "Cybersecurity & Privacy",
    source: "sample:security-wire",
    title: "Privacy regulator fines ad-tech firm over opaque data brokerage",
    body: "A privacy regulator fined an advertising technology firm for building behavioural profiles from location data that could not be meaningfully consented to. The investigation found that the company purchased bids from real-time auctions, which include precise coordinates and device identifiers, and retained them far beyond the auction window. The firm argued that the data was pseudonymous and therefore outside the scope of the regulation, a position the regulator rejected in a forty-page decision. Compliance teams across the sector are now reviewing retention policies for bidstream logs. The company has ninety days to bring its processing into line or face daily penalties.",
    ageHours: 42,
  },
  {
    topic: "Technology & Gadgets",
    source: "sample:tech-daily",
    title: "Foldable phone shipments grow as panel durability problems ease",
    body: "Foldable smartphone shipments grew faster than the wider handset market for the second consecutive quarter, helped by thinner hinge designs and covers that no longer show a visible crease after a month of use. Average selling prices remain roughly double those of a flagship slab phone, which limits the category to premium buyers. Component suppliers report that ultra-thin glass yields have improved enough to support a mid-range model next year. Repairability is still the weakest point: most units cannot have their batteries replaced without destroying the display assembly. Analysts expect the form factor to matter more for tablets and laptops than for phones in the medium term.",
    ageHours: 13,
  },
  {
    topic: "Technology & Gadgets",
    source: "sample:tech-daily",
    title: "Browser vendors converge on a passkeys standard that finally syncs",
    body: "Major browser vendors and platform owners agreed on a shared passkey synchronisation protocol, removing one of the largest practical obstacles to replacing passwords. The specification defines how credentials are delegated across ecosystems, how revocation is signalled when a device is lost, and how enterprises can enforce attestation. Consumer trials showed sign-in completion rates above ninety percent, far higher than for hardware-token flows. Security researchers welcomed the change but warned that synchronised passkeys shift risk to account recovery, which remains the weakest link in most identity systems. Rollout begins in the next platform releases, with legacy two-factor codes supported indefinitely.",
    ageHours: 25,
  },
  {
    topic: "Politics & Policy",
    source: "sample:capitol-note",
    title: "Coalition agrees compromise on housing bill after months of negotiation",
    body: "Governing parties reached a compromise on a housing bill that pairs zoning reform with a construction subsidy, ending months of negotiation that had threatened the coalition's majority. The final text allows mid-rise development by right near transit nodes while preserving local review in designated heritage areas. Developers said the subsidy is too small to move supply, whereas tenant groups called the protections inadequate. The bill now faces an upper-house vote where several independents have demanded changes to the vacancy tax. Officials estimate that the reform could permit two hundred thousand additional units over a decade, though construction capacity is the binding constraint.",
    ageHours: 10,
  },
  {
    topic: "Politics & Policy",
    source: "sample:capitol-note",
    title: "Court ruling forces rewrite of algorithmic decision rules in benefits system",
    body: "An appellate court ruled that an automated eligibility system used in benefit determinations failed a statutory duty to give reasons, forcing the agency to rewrite its decision rules. The judgment did not ban algorithmic scoring but required that every adverse determination explain which inputs drove it and how a claimant can contest them. Campaigners called the decision a template for other jurisdictions dealing with similar systems. The agency said it will publish the model documentation and open a consultation on human review thresholds. Legal scholars noted the court deliberately avoided ruling on whether the system's statistical error rate was itself unlawful.",
    ageHours: 31,
  },
  {
    topic: "Society & Justice",
    source: "sample:capitol-note",
    title: "Migration processing backlog clears as regional pact takes effect",
    body: "The backlog of asylum claims fell for the first time in four years after a regional processing pact took effect, though arrivals themselves did not decline. The agreement distributes responsibility among participating states and funds a shared registration platform, cutting the median time to a first-instance decision from fourteen months to five. Human rights organisations said the pact still relies on accelerated procedures at the border, where legal assistance is thin. Several municipalities reported that housing remains the practical bottleneck, with newly recognised refugees waiting months for accommodation. Officials plan to evaluate the model in two years before extending it to additional states.",
    ageHours: 19,
  },
  {
    topic: "Society & Justice",
    source: "sample:capitol-note",
    title: "Teachers' strike ends with phased pay deal and class-size commitments",
    body: "A three-week teachers' strike ended after unions accepted a phased pay rise tied to enforceable class-size limits and additional classroom support staff. The deal spreads the increase over two years and includes a recruitment bonus for shortage subjects. Union leaders said the class-size commitment matters more than the pay, because workload is the main driver of attrition. The government will fund the agreement partly by reallocating capital budgets, which opposition members criticised as a raid on school maintenance. Independent analysis estimates that one in eight teaching posts is currently vacant in the affected regions.",
    ageHours: 38,
  },
  {
    topic: "Culture & Entertainment",
    source: "sample:culture-desk",
    title: "Independent film sweeps festival awards with a debut shot on borrowed gear",
    body: "A debut feature shot largely on borrowed equipment took the top prize at the festival, and its distributor reported a standing ovation that ran several minutes. The jury praised the film's restrained performances and its refusal to score emotional beats. Production was repeatedly interrupted by financing gaps, and the director said several scenes were rewritten the night before shooting. Streaming platforms are expected to bid for international rights, though the team has said it wants a theatrical run first. Festival programmers noted a broader trend toward small-cast, location-driven films as mid-budget studio productions continue to disappear.",
    ageHours: 21,
  },
  {
    topic: "Sport",
    source: "sample:sports-wire",
    title: "Underdogs force a decider after a comeback in the semi-final second leg",
    body: "Two second-half goals completed a comeback that sends the tie to a deciding match, and eliminated a side that had been unbeaten in the competition for eleven games. The visitors dominated possession but were undone by transitions, conceding both goals within six minutes of losing the ball in the final third. The winning coach credited a tactical switch at half-time, moving to a back three to protect the flanks. Injury concerns overshadowed the result after the captain was stretchered off late in the game. Bookmakers shortened the odds on the comeback side, though the decisive fixture is played at the opponent's ground.",
    ageHours: 16,
  },
  {
    topic: "Sport",
    source: "sample:sports-wire",
    title: "League adopts semi-automated offside after a season of trials",
    body: "The league will adopt semi-automated offside technology from next season after trials cut average decision time from seventy seconds to twenty-five. Player tracking cameras and a sensor inside the ball generate a three-dimensional limb model, which officials review on a pitchside monitor. Referees' associations said the technology reduced the abuse directed at assistant referees, whose marginal calls were previously replayed endlessly. Managers remain divided, with several arguing that the precision exposes offsides that are invisible to the human eye and therefore changes the spirit of the law. The cost of installation is being shared between the league and broadcasters.",
    ageHours: 47,
  },
];

export function fallbackCorpus(): (FeedItem & { sourceName: string })[] {
  return SEEDS.map((seed, i) => ({
    guid: `fallback-${i}-${seed.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`,
    title: seed.title,
    link: "#",
    body: seed.body,
    publishedAt: new Date(hoursAgo(seed.ageHours)),
    imageUrl: null,
    sourceName: seed.source,
  }));
}
