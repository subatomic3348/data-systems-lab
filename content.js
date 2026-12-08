/* All explanations are original summaries written for personal study. */
window.PARTS=[
 {n:1,title:"Foundations of data systems",blurb:"How one machine stores, models and encodes data — the ground every distributed system stands on.",chs:[1,2,3,4]},
 {n:2,title:"Distributed data",blurb:"What changes when data lives on many machines: copies, shards, transactions, failure and agreement.",chs:[5,6,7,8,9]},
 {n:3,title:"Derived data",blurb:"Building systems out of systems: batch jobs and streams that turn one dataset into another.",chs:[10,11]}
];

window.CH=[
/* ================= 1 ================= */
{n:1,slug:"foundations",title:"Reliable, scalable and maintainable applications",short:"Reliability, scalability, maintainability",
idea:"Three questions to ask of any data system: does it keep working when things break, does it keep up when load grows, and can people keep changing it without fear?",
sections:[
{id:"systems",h:"You are building a data system",b:`<p>Most modern applications are <b>data-intensive</b> rather than compute-intensive: the hard part is the amount of data, how complex it is, and how fast it changes. You rarely write a database yourself — instead you glue together building blocks: a database for the source of truth, a cache for speed, a search index for keyword lookup, a queue for asynchronous work, and batch or stream jobs that crunch accumulated data.</p>
<p>The moment your code coordinates several of these (for example, "update the database, then invalidate the cache, then reindex"), <b>you</b> have become the designer of a new special-purpose data system, and its guarantees are yours to define.</p>
<div class="callout"><b>Three lenses</b>Reliability — works correctly even when faults happen. Scalability — reasonable ways to handle growth. Maintainability — many different people can work on it productively over years.</div>`},
{id:"reliability",h:"Reliability: faults are not failures",b:`<p>A <b>fault</b> is one component deviating from spec (a disk dies, a process crashes). A <b>failure</b> is when the system as a whole stops serving users. You cannot prevent all faults, so you design <b>fault-tolerant</b> systems that stop faults from turning into failures. Some teams even inject faults on purpose to keep that machinery exercised.</p>
<ul><li><b>Hardware faults</b> are random and mostly independent. With thousands of disks, one dying every day is normal. Redundancy (RAID, dual power, spare machines) and, increasingly, software that tolerates losing whole machines are the answer.</li>
<li><b>Software faults</b> are correlated: the same bug hits every node at once — a bad input that crashes every server, a runaway process exhausting a shared resource, cascading failures. Mitigate with careful assumptions, isolation, testing, crash-and-restart and constant self-checking.</li>
<li><b>Human errors</b> — especially configuration mistakes — cause a large share of outages. Defend with good abstractions, sandboxes to experiment safely, thorough testing, fast rollback, gradual rollouts, and detailed monitoring.</li></ul>`},
{id:"load",h:"Scalability: first describe the load",b:`<p>"Is it scalable?" is meaningless on its own. Ask instead: <i>if load grows in this particular way, what are our options?</i> That starts by naming your <b>load parameters</b> — requests per second, read/write ratio, concurrent users, cache hit rate, or something specific to your app.</p>
<p>A classic example is a social feed. You can build each user's home feed <b>at read time</b> (look up everyone they follow and merge recent posts) or <b>at write time</b> (when someone posts, push the post into every follower's precomputed feed). Which is cheaper depends on one load parameter: how followers are distributed. Try it below.</p>`,viz:"fanout"},
{id:"perf",h:"Describing performance: think in distributions",b:`<p>For batch jobs we care about <b>throughput</b>; for online services, <b>response time</b>. Response time is not one number — every request differs because of context switches, lost packets, GC pauses, cache misses. So treat it as a <b>distribution</b>.</p>
<ul><li>The <b>median (p50)</b> tells you what a typical user experiences.</li>
<li><b>High percentiles</b> (p95, p99, p99.9) are the <b>tail latencies</b>. The slowest requests often belong to your most valuable users — the ones with the most data.</li>
<li><b>Tail amplification:</b> when one page needs many backend calls in parallel, the user waits for the slowest. Even rare slow calls become common at the page level.</li>
<li>Measure on the client side: queueing delays (head-of-line blocking) are invisible to the server.</li></ul>`,viz:"latency"},
{id:"coping",h:"Approaches for coping with load",b:`<p><b>Scaling up</b> (a bigger machine) is simple but hits cost and size ceilings; <b>scaling out</b> (more machines, "shared-nothing") is more complex. Real systems mix both. <b>Elastic</b> systems add resources automatically; manual scaling is simpler and has fewer surprises.</p>
<p>Stateless services are easy to spread across machines. Stateful ones (databases) are much harder, which is why many teams keep a database on one node until scale forces otherwise. There is no generic scalable architecture: a design for 100,000 tiny requests a second looks nothing like one for 3 huge requests a minute, even if the bytes per second match. Good architectures are built around assumptions about which operations are common.</p>`},
{id:"maint",h:"Maintainability: operability, simplicity, evolvability",b:`<p>Most of a system's cost is not building it but keeping it alive. Three design principles reduce that pain:</p>
<ul><li><b>Operability</b> — make life easy for the people running it: good monitoring, predictable behaviour, automation hooks, sane defaults, documentation, no single-machine dependencies.</li>
<li><b>Simplicity</b> — remove <b>accidental complexity</b> (complexity that comes from the implementation, not the problem). The best tool against it is a good <b>abstraction</b> that hides detail behind a clean facade, like SQL hiding on-disk structures.</li>
<li><b>Evolvability</b> — requirements always change. Simple, well-abstracted systems are easier to modify; agile practices applied at the scale of whole data systems.</li></ul>`}
],
take:["Faults are inevitable; design so they do not become failures.","Name your load parameters before talking about scale.","Report latency as percentiles; watch the tail, not the mean.","Fight accidental complexity with good abstractions."],
missions:["In the feed lab, find the follower count where write-time fan-out stops being cheaper.","In the latency lab, make p99 more than 5× the median by raising the slow-request share.","Set backend calls to 50 and see how often a page hits a p99-slow call."],
quiz:[
{q:"A disk dies in one of your 3,000 servers. The service stays up. What happened?",o:["A failure that was hidden","A fault that the system tolerated","A Byzantine fault","A scalability problem"],a:1,w:"A fault is one component misbehaving; a failure is the whole service stopping. Fault tolerance keeps the first from becoming the second."},
{q:"Why are software bugs often more dangerous than hardware faults?",o:["They are more frequent","They are correlated across nodes, so many fail at once","They cannot be fixed","Hardware never fails"],a:1,w:"Hardware faults are mostly independent; a bug runs on every node with the same input and can take them all down together."},
{q:"Your p50 is 80 ms and p99 is 1.4 s. What does p99 = 1.4 s mean?",o:["Average is 1.4 s","99 out of 100 requests are faster than 1.4 s","1% of requests fail","The fastest request took 1.4 s"],a:1,w:"The 99th percentile is the threshold that 99% of requests come in under; the remaining 1% are slower."},
{q:"A page makes 40 parallel backend calls, each with a 1% chance of being slow. Roughly how often is the page slow?",o:["1%","About 10%","About 33%","40%"],a:2,w:"1 − 0.99^40 ≈ 0.33. The user waits for the slowest call, so rare slowness becomes common."},
{q:"Write-time fan-out (pushing posts to followers' feeds) struggles most with…",o:["Users who read a lot","Accounts with millions of followers","Short posts","Many users following few people"],a:1,w:"One post from a huge account means millions of feed writes. Hybrid designs merge such accounts at read time."},
{q:"Which is accidental complexity?",o:["Handling time zones for a global calendar","Three teams writing the same retry logic differently","Supporting multiple currencies","Users wanting undo"],a:1,w:"Accidental complexity comes from the implementation, not the problem. Duplicated, inconsistent plumbing is a classic case."}
],
gloss:[["Fault","One component deviating from its spec."],["Failure","The system as a whole stops providing its service."],["Load parameter","A number that characterises load, e.g. requests/sec or read/write ratio."],["Tail latency","High-percentile response times (p99, p99.9)."],["Tail amplification","Slowness of one call dominating a request that fans out to many."],["Accidental complexity","Complexity from the implementation rather than the problem itself."]]
},
/* ================= 2 ================= */
{n:2,slug:"models",title:"Data models and query languages",short:"Data models & queries",
idea:"The shape you give your data — tables, documents or graphs — decides which questions are easy to ask and which are painful.",
sections:[
{id:"layers",h:"Models stacked on models",b:`<p>Every layer of software represents data in terms of the layer below: your app has objects; you store them as JSON or rows; the database turns those into bytes on disk; hardware turns bytes into electrical charge. Each layer hides the complexity of the one under it. The model you choose at the top shapes how you <i>think</i> about the problem, not just how you store it.</p>`},
{id:"relvsdoc",h:"Relational vs document",b:`<p>The <b>relational model</b> splits data into tables of rows and lets you combine them with joins. The <b>document model</b> (JSON-like) stores a self-contained tree per record.</p>
<ul><li>Document models shine for <b>one-to-many</b> trees that are loaded together, like a profile with its job history — one fetch, good <b>locality</b>, less translation between objects and storage (the "impedance mismatch").</li>
<li>They struggle with <b>many-to-one and many-to-many</b> relationships: if many profiles reference the same company, either you duplicate its name everywhere or you store an ID and join — and weak join support pushes that work into application code.</li>
<li>Storing IDs instead of human text is <b>normalisation</b>: one place to update, consistent spelling, easy translation and search.</li></ul>
<p>Switch views below to see the same data in all three shapes, and click a row to follow the joins.</p>`,viz:"models"},
{id:"history",h:"History rhymes",b:`<p>Early hierarchical databases stored trees — just like JSON documents — and were great for one-to-many but awkward for many-to-many. The network model let records have multiple parents, but programmers had to navigate <b>access paths</b> by hand, like walking a linked list. The relational model won because a <b>query optimiser</b> chooses the access path for you: add an index and every query can benefit without code changes.</p>
<p>Today the two worlds converge: relational databases accept JSON columns, and document databases add joins.</p>`},
{id:"schema",h:"Schema-on-read vs schema-on-write",b:`<p>"Schemaless" really means <b>schema-on-read</b>: structure is implicit and interpreted when data is read, like dynamic typing. <b>Schema-on-write</b> (relational) checks structure at write time, like static typing.</p>
<p>Schema-on-read is convenient when records are heterogeneous or structure is decided by outside systems. When changing a format, a schemaless app writes code that handles both old and new shapes; a relational app runs a migration (often fast — except when it rewrites every row).</p>`},
{id:"declarative",h:"Declarative beats imperative for queries",b:`<p>An <b>imperative</b> query spells out the steps (loop, filter, append). A <b>declarative</b> query (SQL, CSS selectors) describes <i>what</i> you want and lets the system decide <i>how</i>. That hides implementation details, so the database can add indexes, reorder work, or run in parallel across cores without you rewriting anything.</p>
<p><b>MapReduce querying</b> sits in between: you write small pure functions (map and reduce) and the framework decides where and when they run.</p>`},
{id:"graph",h:"Graph models",b:`<p>When almost everything can relate to everything — social networks, road maps, fraud rings — model data as <b>vertices</b> and <b>edges</b>. A <b>property graph</b> gives each vertex and edge a label and key-value properties; any vertex can connect to any other, and you can traverse in both directions.</p>
<ul><li><b>Cypher</b>-style languages describe patterns of arrows, and the engine finds matches, including variable-length paths.</li>
<li>In SQL the same query needs <b>recursive common table expressions</b> and becomes long and awkward.</li>
<li><b>Triple stores</b> store everything as (subject, predicate, object); <b>Datalog</b> builds queries from small rules that combine like functions.</li></ul>
<p>Run the traversal below to watch a "who lives somewhere in Europe?" query walk the graph.</p>`,viz:"graph"}
],
take:["Documents fit self-contained trees; relations fit interconnected data.","Normalise with IDs when many records point to the same thing.","Declarative queries let the engine get faster without code changes.","Graphs win when relationships are the data."],
missions:["In the model lab, click a person in the relational view and count the joins needed.","Run the graph query, then run the second query and compare traversal depth.","Write in your notes: which part of your current app is a tree, and which part is a graph?"],
quiz:[
{q:"Which data is the best fit for a document model?",o:["A social network of friendships","A blog post with its comments, always loaded together","Flight routes between airports","An org chart where people have many managers"],a:1,w:"A one-to-many tree loaded as a unit gains from locality and needs no joins."},
{q:"Storing a company's ID instead of its name in each profile is an example of…",o:["Denormalisation","Normalisation","Sharding","Schema-on-read"],a:1,w:"Keeping the human-meaningful value in one place and referencing it by ID removes duplication."},
{q:"What made the relational model beat the network model?",o:["Faster disks","A query optimiser that picks access paths automatically","Built-in JSON support","Graph traversal"],a:1,w:"Programmers no longer navigated pointers by hand; the optimiser decided how to execute queries."},
{q:"'Schemaless' document databases are better described as…",o:["Having no structure","Schema-on-read","Schema-on-write","Strongly typed"],a:1,w:"The structure still exists; it is interpreted by the reading code, not enforced on write."},
{q:"Why can a database parallelise SQL more easily than an imperative loop?",o:["SQL is compiled","A declarative query states the result, not the order of steps","Loops are slow","SQL uses indexes"],a:1,w:"Without a mandated order of operations, the engine is free to split work across cores."},
{q:"Finding everyone within any number of 'part of' hops of 'Europe' needs…",o:["A single join","Variable-length path traversal","A full-text index","Column storage"],a:1,w:"The depth is unknown in advance, so you need recursive traversal — natural in graph queries, awkward in SQL."}
],
gloss:[["Impedance mismatch","The awkward translation between application objects and database tables."],["Normalisation","Storing each fact once and referring to it by ID."],["Schema-on-read","Structure interpreted when data is read, not enforced when written."],["Property graph","Vertices and edges, each with a label and properties."],["Declarative query","Describes the result wanted, leaving execution to the engine."],["Triple store","A store of (subject, predicate, object) statements."]]
},
/* ================= 3 ================= */
{n:3,slug:"storage",title:"Storage and retrieval",short:"Storage engines & indexes",
idea:"Under every database sits a storage engine. Two families dominate — log-structured and page-oriented — and analytics wants a different layout altogether.",
sections:[
{id:"log",h:"The simplest database: an append-only log",b:`<p>Imagine a database that appends <code>key,value</code> to a file on every write and, on read, scans for the last match. Writes are fantastic (sequential appends), reads are terrible (O(n) scans). An <b>index</b> is extra structure derived from the data to speed up reads — at the cost of slowing every write. That trade-off is why databases don't index everything by default.</p>
<p>The simplest index is an in-memory <b>hash map</b> from key to byte offset. To stop the log growing forever, split it into <b>segments</b> and run <b>compaction</b>: keep only the latest value per key, drop deleted keys (marked with a <b>tombstone</b>), write a fresh segment, and switch readers over.</p>`,viz:"hashlog"},
{id:"hashlimits",h:"Why logs, and where hash indexes stop",b:`<ul><li>Sequential writes are much faster than random writes, especially on spinning disks, and still kinder to SSDs.</li>
<li>Crash recovery is simpler: a segment is never modified in place, so a half-written record can be detected and dropped.</li>
<li>Limits: all keys must fit in memory, and <b>range queries</b> (all keys between <code>k1000</code> and <code>k1999</code>) need a lookup per key.</li></ul>`},
{id:"lsm",h:"SSTables and LSM-trees",b:`<p>Keep segments <b>sorted by key</b> and you get a <b>Sorted String Table</b>. Sorting unlocks three things: merging segments is a simple merge sort; you only need a <b>sparse index</b> (one key every few kilobytes), and ranges become cheap.</p>
<ol><li>Writes go to an in-memory balanced tree, the <b>memtable</b> (plus a write-ahead log for crash safety).</li>
<li>When it grows past a threshold, it's written out as a new SSTable.</li>
<li>Reads check the memtable, then the newest SSTable, then older ones.</li>
<li>Background <b>compaction</b> merges SSTables and discards overwritten values.</li></ol>
<p>A <b>Bloom filter</b> per table answers "definitely not here" so reads for missing keys skip most files. Compaction strategies differ: <b>size-tiered</b> merges similar-sized tables; <b>leveled</b> keeps key ranges in fixed levels.</p>`,viz:"lsm"},
{id:"btree",h:"B-trees: the standard for decades",b:`<p>A <b>B-tree</b> breaks the database into fixed-size <b>pages</b> (often 4 KB) and overwrites them in place. Each page holds keys and references to child pages covering the ranges between keys. A lookup walks from the root to a leaf. The number of child references per page is the <b>branching factor</b> — typically hundreds — so a four-level tree can address hundreds of terabytes.</p>
<p>When an insert overflows a page, it <b>splits</b> into two half-full pages and the parent gains a key. Splits can ripple up; the tree stays perfectly balanced. Because overwrites are dangerous if the machine crashes mid-split, B-trees keep a <b>write-ahead log</b> and use latches for concurrency.</p>`,viz:"btree"},
{id:"compare",h:"LSM-tree vs B-tree",b:`<table class="cmp"><tr><th></th><th>LSM-tree</th><th>B-tree</th></tr>
<tr><td>Writes</td><td>Usually faster; sequential</td><td>Each write touches a whole page + WAL</td></tr>
<tr><td>Reads</td><td>May check several tables</td><td>Predictable: one path root→leaf</td></tr>
<tr><td>Disk space</td><td>Compresses well, little fragmentation</td><td>Pages left partly empty after splits</td></tr>
<tr><td>Risk</td><td>Compaction can fall behind and hurt tail latency</td><td>Each key lives in exactly one place — easier transactional locking</td></tr></table>
<p><b>Write amplification</b> — one logical write causing many physical writes — matters for both, and for SSD lifetime. Benchmark with your own workload.</p>`},
{id:"otherix",h:"Other indexing structures",b:`<ul><li><b>Secondary indexes</b> map non-unique values to rows; the stored value can be the row itself (<b>clustered</b>), a pointer to a heap file, or a few columns (<b>covering</b> index).</li>
<li><b>Multi-column</b> indexes: concatenated keys, or spatial structures like R-trees for queries such as "latitude and longitude in range".</li>
<li><b>Fuzzy</b> indexes for full-text search tolerate typos.</li>
<li><b>In-memory databases</b> are fast mostly because they avoid encoding data structures for disk, and they can offer structures (sets, priority queues) that are hard on disk.</li></ul>`},
{id:"olap",h:"Transactions vs analytics",b:`<p><b>OLTP</b> workloads touch a few records by key, with low latency, driven by user actions. <b>OLAP</b> workloads scan millions of rows and aggregate a few columns, driven by analysts. Running heavy analytics on the OLTP database hurts users, so companies copy data via <b>ETL</b> into a <b>data warehouse</b>.</p>
<p>Warehouses usually use a <b>star schema</b>: a huge central <b>fact table</b> (one row per event, e.g. per sale) with foreign keys into <b>dimension tables</b> (who, what, where, when). Snowflake schemas normalise dimensions further.</p>`},
{id:"columns",h:"Column-oriented storage",b:`<p>Fact tables can be hundreds of columns wide, but a query reads four or five. Row storage loads every column of every row; <b>column storage</b> keeps each column in its own file, so a query reads only what it needs.</p>
<ul><li>Columns have few distinct values, so they <b>compress</b> beautifully: bitmaps per value, then run-length encoding.</li>
<li>Choosing a <b>sort order</b> (e.g. by date, then product) makes the first sort column compress to almost nothing and speeds range filters.</li>
<li>Writes are harder — new rows go to an in-memory store first and merge later, like an LSM-tree.</li>
<li><b>Materialised views</b> and <b>data cubes</b> precompute common aggregates.</li></ul>`,viz:"columns"}
],
take:["Indexes speed reads and slow writes — always a trade-off.","LSM: memtable → SSTables → compaction. B-tree: pages, splits, WAL.","OLTP is lookups by key; OLAP is scans over few columns.","Columnar layout + compression makes analytics fast."],
missions:["Hash-log lab: write the same key 5 times, then compact and count segments.","LSM lab: trigger a flush and a compaction, then look up a key that does not exist and watch the Bloom filters.","B-tree lab: insert 1–15 in order and count how many splits occur.","Column lab: compare bytes scanned in row vs column layout."],
quiz:[
{q:"Why does adding an index slow down writes?",o:["Indexes lock the table","Every write must also update the index","Indexes use more CPU on reads","They force random reads"],a:1,w:"An index is derived data that must be kept in sync on every write."},
{q:"What does an SSTable have that a plain log segment doesn't?",o:["Compression","Records sorted by key","A B-tree","Tombstones"],a:1,w:"Sorted order allows merge-sort compaction, sparse indexes and range scans."},
{q:"A Bloom filter in an LSM-tree helps by…",o:["Sorting the memtable","Saying a key is definitely absent so a table can be skipped","Compressing values","Replacing the WAL"],a:1,w:"It can give false positives but never false negatives, so 'no' is trustworthy."},
{q:"What happens when a B-tree page overflows?",o:["It is appended to the log","It splits into two pages and the parent gains a key","The tree is rebuilt","The key is rejected"],a:1,w:"Splits keep the tree balanced; they may cascade up to the root."},
{q:"A query sums one column across 500M rows of a 100-column table. Best layout?",o:["Row-oriented with B-tree","Column-oriented","Hash index","Graph store"],a:1,w:"Column storage reads only the needed column, often heavily compressed."},
{q:"In a star schema, what is in the fact table?",o:["One row per event, with keys to dimensions","Product descriptions","Only aggregates","User passwords"],a:0,w:"Facts are events (sales, clicks); dimensions describe who/what/where/when."}
],
gloss:[["Memtable","In-memory sorted tree receiving new writes in an LSM engine."],["SSTable","Immutable file of key-value pairs sorted by key."],["Compaction","Merging segments and discarding overwritten or deleted values."],["Tombstone","Marker meaning 'this key was deleted'."],["Bloom filter","Compact structure answering 'definitely not present' or 'maybe present'."],["Write-ahead log","Append-only record of changes written before applying them, for crash recovery."],["Branching factor","Number of child references in one B-tree page."],["Write amplification","One logical write causing many physical writes."],["Star schema","A fact table surrounded by dimension tables."],["Column store","Storing each column's values together rather than each row's."]]
},
/* ================= 4 ================= */
{n:4,slug:"encoding",title:"Encoding and evolution",short:"Encoding & schema evolution",
idea:"Data outlives code. Encodings with explicit schemas let old and new versions of your software read each other's bytes.",
sections:[
{id:"compat",h:"Old and new code, living side by side",b:`<p>Applications change; their data formats change with them. But you can't upgrade everything at once: servers roll out one at a time, and mobile users update whenever they feel like it. So for a while, old and new code — and old and new data — coexist.</p>
<ul><li><b>Backward compatibility</b>: newer code can read data written by older code. (Usually easy — you know the old format.)</li>
<li><b>Forward compatibility</b>: older code can read data written by newer code. (Harder — old code must ignore what it doesn't understand.)</li></ul>`},
{id:"formats",h:"From objects to bytes",b:`<p>In memory, data lives in objects and pointers. To store or send it you <b>encode</b> (serialise) it into bytes and later <b>decode</b> it.</p>
<ul><li><b>Language-specific</b> formats (Java serialisation, Python pickle) are convenient but tie you to one language, can execute arbitrary code on decode (a security hole), and handle versioning poorly.</li>
<li><b>JSON, XML, CSV</b> are human-readable and universal but fuzzy: numbers vs strings are ambiguous, large integers lose precision in some parsers, binary data needs Base64, and schemas are optional and complex.</li>
<li><b>Binary JSON variants</b> (MessagePack and friends) save only a little space because field names are still in every record.</li></ul>`},
{id:"thrift",h:"Schemas with field tags: Thrift and Protocol Buffers",b:`<p>These formats need a schema, and each field gets a numeric <b>tag</b>. The encoding contains tags instead of names, plus compact variable-length integers — so records shrink dramatically.</p>
<ul><li>You can rename a field freely (only the tag is on the wire), but <b>never change a tag</b>.</li>
<li>Adding a field: give it a new tag. Old code skips tags it doesn't know (forward compatible). New fields must be optional or have a default so new code can read old data (backward compatible).</li>
<li>Removing a field: only optional ones, and never reuse its tag.</li></ul>
<p>Edit the record below and watch every encoding's bytes change.</p>`,viz:"encode"},
{id:"avro",h:"Avro: schemas without tags",b:`<p>Avro's encoding contains no field names and no tags — just values concatenated in schema order. To decode you need the exact <b>writer's schema</b>. The reader resolves it against its own <b>reader's schema</b>, matching fields by name, filling missing ones with defaults and ignoring extras.</p>
<p>The writer's schema travels with the data: once at the start of a large file, as a version number in a database record, or negotiated per connection. Because there are no tags to assign by hand, Avro is friendly to <b>dynamically generated schemas</b> — e.g. dumping a database table whose columns change.</p>
<p>Try each change below and see which direction of compatibility survives.</p>`,viz:"evolve"},
{id:"flow",h:"How data flows between processes",b:`<ul><li><b>Through databases</b>: the writer encodes, a future reader decodes — "sending a message to your future self". Data outlives code, so a single old row may stay untouched for years. Watch out: old code reading and rewriting a record can silently drop new fields.</li>
<li><b>Through services (REST and RPC)</b>: RPC tries to make a network call look like a local function call, but networks lose requests, time out, retry (needing idempotence), and have variable latency. Servers usually upgrade first, so requests need backward compatibility and responses forward compatibility.</li>
<li><b>Through asynchronous messages</b>: a broker buffers messages, redelivers after crashes, decouples senders from receivers and allows one-to-many delivery. Actor frameworks use messages within a cluster.</li></ul>`}
],
take:["Backward = new reads old. Forward = old reads new.","Field tags are the contract; names are not on the wire.","Avro matches by name using writer's and reader's schemas.","Schemas double as documentation and enable code generation."],
missions:["Encode the same record in all four formats and note the byte counts.","Add a 6th interest and see which format grows least.","In the evolution lab, find the two changes that break forward compatibility."],
quiz:[
{q:"Old mobile app versions must read messages from your new server. That requires…",o:["Backward compatibility","Forward compatibility","Avro","Normalisation"],a:1,w:"Old code reading new data = forward compatibility."},
{q:"In Protocol Buffers, which change is safe?",o:["Changing a field's tag","Renaming a field","Adding a required field","Reusing an old tag"],a:1,w:"Names never appear on the wire; tags do."},
{q:"Why is Avro's encoding even smaller than Protocol Buffers'?",o:["It compresses with gzip","It omits field tags; values appear in schema order","It drops strings","It uses floats"],a:1,w:"Without tags or names, the decoder relies on the writer's schema to know what each value is."},
{q:"Old code reads a record with a new field and writes it back. Risk?",o:["Corrupted tags","The new field may be silently dropped","Deadlock","None"],a:1,w:"If old code decodes into objects without the field, re-encoding loses it unless unknown fields are preserved."},
{q:"Why is RPC never quite like a local function call?",o:["It uses JSON","Networks can lose, delay or duplicate requests","Functions can't return objects","It's always slower than REST"],a:1,w:"Timeouts leave you unsure whether the call happened; retries need idempotence."},
{q:"A field added in a new schema must have a default because…",o:["Old code requires it","New code reading old data needs a value for it","It speeds encoding","Tags demand it"],a:1,w:"Old records lack the field, so a default keeps new code backward compatible."}
],
gloss:[["Encoding","Turning in-memory data into bytes (serialisation)."],["Backward compatibility","New code can read data written by old code."],["Forward compatibility","Old code can read data written by new code."],["Field tag","Numeric identifier for a field in Thrift/Protobuf encodings."],["Varint","Variable-length integer encoding: small numbers use fewer bytes."],["Writer's schema","The schema used when data was encoded (Avro)."],["Reader's schema","The schema the decoding application expects (Avro)."],["Idempotence","An operation that has the same effect whether applied once or many times."]]
},
/* ================= 5 ================= */
{n:5,slug:"replication",title:"Replication",short:"Replication",
idea:"Keep copies of the same data on several machines — for availability, read scale and locality — and face the consequences when copies disagree.",
sections:[
{id:"leaders",h:"Leaders and followers",b:`<p>Replication keeps a copy of the same data on several nodes: to stay available when some fail, to serve more reads, and to sit closer to users. The difficulty is all in handling <b>changes</b>.</p>
<p>The common design is <b>single-leader</b>: all writes go to the leader, which streams a <b>replication log</b> to followers that apply changes in the same order. Reads may go to any replica.</p>
<ul><li><b>Synchronous</b> follower: the leader waits for its confirmation. Guaranteed up to date, but one slow follower blocks all writes.</li>
<li><b>Asynchronous</b>: the leader doesn't wait. Fast, but a leader crash can lose acknowledged writes.</li>
<li><b>Semi-synchronous</b>: one follower synchronous, the rest async — a common compromise.</li></ul>`,viz:"replication"},
{id:"outage",h:"Adding followers and surviving outages",b:`<p>A new follower starts from a consistent <b>snapshot</b>, then requests every change since the snapshot's exact log position. A crashed follower does the same with its last processed position (<b>catch-up recovery</b>).</p>
<p>Leader failure needs <b>failover</b>: detect the failure (usually a timeout), choose a new leader (the most up-to-date replica), and reconfigure clients. Each step is full of traps:</p>
<ul><li>Async writes the old leader never shipped are <b>lost</b> — dangerous if other systems already saw them.</li>
<li><b>Split brain</b>: two nodes both think they're leader.</li>
<li>Timeout too short → needless failovers during load spikes; too long → slow recovery.</li></ul>`},
{id:"logs",h:"How the replication log is implemented",b:`<ul><li><b>Statement-based</b>: ship the SQL. Breaks on non-deterministic functions like <code>NOW()</code> or <code>RAND()</code>.</li>
<li><b>Write-ahead log shipping</b>: ship the storage engine's low-level byte changes. Tightly coupled to the engine version — makes zero-downtime upgrades hard.</li>
<li><b>Logical (row-based) log</b>: describe changes per row (inserted values, key of deleted row). Decoupled from storage internals and easy for outside systems to consume (change data capture).</li>
<li><b>Trigger-based</b>: application code reacts to changes; flexible but slower and buggier.</li></ul>`},
{id:"lag",h:"The trouble with replication lag",b:`<p>Async followers are <b>eventually consistent</b>: stop writing and they'll catch up. Under normal load lag is milliseconds; under stress it can be minutes. Lag causes three classic anomalies:</p>
<ul><li><b>Read-your-writes</b>: you post a comment, refresh, and it's gone (you read from a lagging follower). Fix: read your own data from the leader, or track your last write's timestamp.</li>
<li><b>Monotonic reads</b>: you see a comment, refresh, it disappears — your second read hit a staler replica. Fix: pin each user to one replica.</li>
<li><b>Consistent prefix reads</b>: you see an answer before its question, because they're on different partitions. Fix: write causally related data to the same partition.</li></ul>
<p>Use "Read from follower 2" right after a write in the lab above to cause a read-your-writes violation.</p>`},
{id:"multi",h:"Multi-leader replication",b:`<p>Allow writes at several leaders — one per datacenter, an offline-capable mobile app (each device is a leader), or real-time collaborative editing. Each leader forwards its writes to the others.</p>
<p>The price is <b>write conflicts</b>: the same record edited at two leaders concurrently. Strategies: avoid conflicts (route all writes for a record to one leader); converge with <b>last write wins</b> (simple, but silently loses data); merge values; or record the conflict and let application code or the user resolve it. Topologies (circular, star, all-to-all) affect how failures and ordering behave.</p>`},
{id:"leaderless",h:"Leaderless replication and quorums",b:`<p>In Dynamo-style systems, clients send each write to several replicas and read from several too. With <b>n</b> replicas, a write must be confirmed by <b>w</b> nodes and a read must query <b>r</b> nodes. If <b>w + r &gt; n</b>, the read set and write set overlap, so at least one node read has the latest value (as judged by version numbers).</p>
<ul><li>Stale replicas are repaired by <b>read repair</b> (client fixes them on read) and <b>anti-entropy</b> (background syncing).</li>
<li><b>Sloppy quorums</b> accept writes on any reachable nodes during a network problem, then <b>hinted handoff</b> delivers them home — more availability, weaker guarantees.</li>
<li>Even with w + r &gt; n there are edge cases: concurrent writes, writes that partly fail, and clock-based conflict resolution.</li></ul>`,viz:"quorum"},
{id:"concurrent",h:"Detecting concurrent writes",b:`<p>Two operations are <b>concurrent</b> if neither knew about the other — it has nothing to do with wall-clock overlap. If B builds on A, A <b>happened before</b> B and B should win. If they're concurrent, there's a conflict to resolve.</p>
<p>Servers track this with <b>version numbers</b>: a client must send back the version it last read; the server keeps all values that the write didn't know about as <b>siblings</b>. With many replicas, each keeps its own counter, giving a <b>version vector</b>. Siblings can be merged (e.g. union of shopping carts), with <b>tombstones</b> for removals.</p>`}
],
take:["Sync = safe but blocking; async = fast but can lose writes.","Failover is dangerous: lost writes, split brain, bad timeouts.","Lag breaks read-your-writes, monotonic reads, consistent prefix.","Quorums: w + r > n gives overlap, not perfection."],
missions:["Async mode: write, then immediately read from follower 2 to see a stale read.","Write several values, then kill the leader before they replicate: which writes are lost?","Quorum lab: set n=5, w=2, r=2 and run 100 trials. Then raise r to 4."],
quiz:[
{q:"Why do many setups make only one follower synchronous?",o:["To save disk","So one slow node can't block every write while still guaranteeing two copies","Because async is illegal","To avoid failover"],a:1,w:"Semi-synchronous: at least two up-to-date copies without depending on every follower."},
{q:"Statement-based replication breaks when a statement contains…",o:["A WHERE clause","NOW() or RAND()","A primary key","An index"],a:1,w:"Non-deterministic functions produce different values on each replica."},
{q:"You comment, refresh, and your comment is missing. Which guarantee broke?",o:["Monotonic reads","Read-your-writes","Consistent prefix","Linearizability of clocks"],a:1,w:"You failed to see your own write because you read from a lagging replica."},
{q:"n=5, w=3. What minimum r guarantees overlap?",o:["1","2","3","5"],a:2,w:"w + r > n → 3 + r > 5 → r ≥ 3."},
{q:"Last-write-wins conflict resolution…",o:["Never loses data","Can silently discard concurrent writes","Requires consensus","Needs a single leader"],a:1,w:"Only one of the concurrent writes survives; the others vanish without error."},
{q:"Two writes are concurrent when…",o:["They happen in the same millisecond","Neither knew about the other","They hit the same replica","They update different keys"],a:1,w:"Concurrency is about causal knowledge, not physical time."}
],
gloss:[["Leader (primary)","The replica that accepts writes and orders them."],["Follower (replica)","A copy that applies the leader's change stream."],["Failover","Promoting a follower when the leader fails."],["Split brain","Two nodes simultaneously believing they are leader."],["Replication lag","Delay between a write on the leader and its arrival on a follower."],["Read-your-writes","A user always sees their own updates."],["Monotonic reads","A user never sees time go backwards across reads."],["Quorum","Minimum number of nodes that must acknowledge a read or write."],["Read repair","Fixing stale replicas detected during a read."],["Hinted handoff","Temporarily storing writes for an unreachable node and forwarding them later."],["Version vector","A set of per-replica counters used to detect concurrent writes."]]
},
/* ================= 6 ================= */
{n:6,slug:"partitioning",title:"Partitioning",short:"Partitioning (sharding)",
idea:"When data or load outgrows one machine, split it into partitions — and work hard to keep any one partition from getting all the heat.",
sections:[
{id:"why",h:"Why partition, and how it pairs with replication",b:`<p><b>Partitioning</b> (also called sharding, regions, tablets, vnodes) splits a dataset so each record belongs to exactly one partition. The aim is <b>scalability</b>: spread data and query load across many machines.</p>
<p>It's usually combined with replication: each partition has a leader and followers, and each node hosts leaders for some partitions and followers for others. The goal is <b>even spread</b>. An uneven split is <b>skewed</b>, and a partition with disproportionate load is a <b>hot spot</b>.</p>`},
{id:"keys",h:"Key range vs hash of key",b:`<ul><li><b>Key-range partitioning</b>: each partition owns a contiguous range of keys, like volumes of an encyclopedia. Range scans are efficient — but access patterns can concentrate load. Timestamp keys send every new write to the "today" partition.</li>
<li><b>Hash partitioning</b>: hash the key and assign hash ranges to partitions. Load spreads evenly, but range queries must hit every partition. A compromise: a <b>compound key</b> where only the first part is hashed and the rest is sorted within the partition.</li></ul>
<p>Hashing can't fix a single celebrity key that gets all the traffic. One trick: append a small random number to that key, spreading writes across e.g. 100 keys — at the cost of reads having to combine them.</p>`,viz:"partition"},
{id:"secondary",h:"Secondary indexes across partitions",b:`<ul><li><b>Document-partitioned (local) index</b>: each partition indexes only its own records. Writes are simple, but a query by secondary attribute must <b>scatter/gather</b> across all partitions — prone to tail latency.</li>
<li><b>Term-partitioned (global) index</b>: the index itself is partitioned by the indexed value (e.g. all "colour:red" entries live in one place). Reads are efficient; writes may update several partitions and are often asynchronous.</li></ul>`},
{id:"rebalance",h:"Rebalancing",b:`<p>Over time you add machines or lose them, so partitions must move. Requirements: load ends up fair, the database keeps serving during the move, and no more data moves than necessary.</p>
<ul><li><b>Don't use hash mod N</b>: change N and almost every key moves.</li>
<li><b>Fixed number of partitions</b>: create many more partitions than nodes (e.g. 1,000 for 10 nodes). A new node steals whole partitions from others; keys never change partition.</li>
<li><b>Dynamic partitioning</b>: split a partition when it grows too big, merge when it shrinks (natural for key ranges).</li>
<li><b>Proportional to nodes</b>: a fixed number of partitions per node.</li></ul>
<p>Automatic rebalancing is convenient but risky: combined with automatic failure detection it can cascade. Many operators keep a human in the loop.</p>`,viz:"rebalance"},
{id:"routing",h:"Request routing",b:`<p>When a client wants key <code>k</code>, who does it ask? Three options: contact any node and let it forward; go through a partition-aware <b>routing tier</b>; or make the client itself partition-aware. Each needs an up-to-date map of partitions to nodes, often stored in a coordination service such as ZooKeeper, or spread by a <b>gossip protocol</b>.</p>
<p><b>Massively parallel processing</b> (MPP) warehouses go further, breaking one complex analytic query into stages that run across many partitions in parallel.</p>`}
],
take:["Partition for scale; replicate for fault tolerance — usually both.","Key ranges enable scans but invite hot spots; hashes spread load.","Never rebalance with hash mod N.","Secondary indexes are local (scatter/gather) or global (term-partitioned)."],
missions:["Partition lab: stream timestamp keys under key-range partitioning and find the hot partition.","Switch on the celebrity key, then the random-suffix fix.","Rebalance lab: go from 4 to 5 nodes under both strategies and compare % of keys moved."],
quiz:[
{q:"Sequential timestamp keys under key-range partitioning cause…",o:["Even load","All writes hitting one partition","Faster scans everywhere","Hash collisions"],a:1,w:"New keys all fall into the latest range, creating a hot spot."},
{q:"Main downside of hash partitioning?",o:["Hot spots","Range queries must go to all partitions","No replication","Requires a leader"],a:1,w:"Adjacent keys get scattered, losing efficient range scans."},
{q:"Why not assign partitions with hash(key) mod N?",o:["It's slow to compute","Changing N moves most keys","It's not deterministic","It skews load"],a:1,w:"Going from 10 to 11 nodes reassigns almost every key."},
{q:"Querying a document-partitioned secondary index requires…",o:["One partition","Scatter/gather across all partitions","A global lock","Consensus"],a:1,w:"Each partition only indexes its own documents."},
{q:"With a fixed number of partitions, adding a node…",o:["Re-hashes all keys","Moves whole partitions to the new node","Splits every partition","Requires downtime"],a:1,w:"Keys keep their partition; only partition-to-node assignment changes."},
{q:"A key with extreme traffic can be spread by…",o:["Bigger machines only","Appending a random suffix to the key","Removing replicas","Hashing twice"],a:1,w:"Writes spread over many sub-keys; reads must gather them."}
],
gloss:[["Partition (shard)","A subset of the data; each record lives in exactly one."],["Skew","Uneven distribution of data or load across partitions."],["Hot spot","A partition receiving disproportionate load."],["Scatter/gather","Sending a query to all partitions and combining results."],["Global (term-partitioned) index","A secondary index partitioned by the indexed value."],["Rebalancing","Moving partitions between nodes to even out load."],["Gossip protocol","Nodes spreading cluster state by talking to random peers."]]
},
/* ================= 7 ================= */
{n:7,slug:"transactions",title:"Transactions",short:"Transactions & isolation",
idea:"A transaction groups several reads and writes into one unit that either fully happens or not at all — and isolation levels decide how much concurrent transactions can see of each other.",
sections:[
{id:"acid",h:"What ACID actually means",b:`<ul><li><b>Atomicity</b> — better named <i>abortability</i>: if anything fails mid-way, all writes of the transaction are discarded, so retrying is safe.</li>
<li><b>Consistency</b> — your application's invariants (credits equal debits) hold. This is really the application's job; the database only helps.</li>
<li><b>Isolation</b> — concurrent transactions don't step on each other; ideally <b>serializable</b>, as if run one at a time.</li>
<li><b>Durability</b> — committed data survives crashes (disk + WAL, or replication). Nothing is perfectly durable.</li></ul>
<p>Transactions can involve one object (atomic compare-and-set, atomic increments) or many (updating a row and its denormalised counter, a foreign-key pair, a secondary index). Multi-object transactions are what make errors simple to handle.</p>`},
{id:"rc",h:"Read committed",b:`<p>The most basic isolation level promises two things:</p>
<ul><li><b>No dirty reads</b>: you never see another transaction's uncommitted writes.</li>
<li><b>No dirty writes</b>: you never overwrite another transaction's uncommitted writes.</li></ul>
<p>Implemented with row-level write locks, and by remembering the old committed value to serve readers while a write is in progress. It still allows plenty of anomalies — step through the scenarios below.</p>`,viz:"isolation"},
{id:"si",h:"Snapshot isolation",b:`<p><b>Read skew</b> (a non-repeatable read): a transaction reads two accounts at different moments and sees money "missing" mid-transfer. Fatal for backups and long analytic queries.</p>
<p><b>Snapshot isolation</b> lets each transaction read from a consistent snapshot as of its start. It's implemented with <b>MVCC</b>: the database keeps several committed versions of each row, tagged with the transaction ID that created or deleted it. A reader ignores versions from transactions that hadn't committed when it began. Readers never block writers, writers never block readers.</p>`},
{id:"lost",h:"Preventing lost updates",b:`<p>Two transactions each <b>read, modify, write</b> the same value (incrementing a counter, editing a document). One overwrites the other. Defences:</p>
<ul><li><b>Atomic write operations</b>: <code>UPDATE c SET v = v + 1</code>.</li>
<li><b>Explicit locking</b>: <code>SELECT … FOR UPDATE</code>.</li>
<li><b>Automatic detection</b>: some snapshot-isolation engines abort the second transaction.</li>
<li><b>Compare-and-set</b>: update only if the value is still what you read.</li>
<li>With replication, conflicts need merging or commutative operations; last-write-wins loses updates.</li></ul>`},
{id:"skew",h:"Write skew and phantoms",b:`<p><b>Write skew</b> is subtler: two transactions read the same condition, both decide it's fine, then each writes <i>different</i> objects — together breaking the rule. Two people both check that a meeting room is free at 2pm and both book it. No single row was updated twice, so snapshot isolation doesn't notice.</p>
<p>The pattern is: SELECT checks a condition → app decides → write changes the condition. When the write <i>adds</i> a row the SELECT would have found, it's a <b>phantom</b>: there was nothing to lock. Fixes: true serializability, or <b>materialising conflicts</b> (pre-create a row per room-slot to lock).</p>`},
{id:"serial",h:"Three routes to serializability",b:`<ul><li><b>Actual serial execution</b>: run transactions one at a time on a single thread. Viable now that RAM is big and OLTP transactions are short — but each transaction must be a stored procedure (no back-and-forth with the app), data must mostly fit in memory, and throughput is one core per partition.</li>
<li><b>Two-phase locking (2PL)</b>: readers and writers block each other. Shared locks for reads, exclusive for writes, held until commit. <b>Predicate</b> or <b>index-range locks</b> cover phantoms. Safe but slow and deadlock-prone; latency is unpredictable.</li>
<li><b>Serializable Snapshot Isolation (SSI)</b>: optimistic. Run on a snapshot without blocking, but track when a transaction's reads become outdated by another's commit; at commit time, abort if its premise is stale. Great when contention is low.</li></ul>
<p>In the lab, run the meeting-room scenario at every level: only "Serializable" catches it.</p>`}
],
take:["Atomicity = safe to retry after an abort.","Read committed ≠ safe from read skew or lost updates.","Snapshot isolation (MVCC) still allows write skew.","Serializable: serial execution, 2PL, or SSI."],
missions:["Run every scenario under 'No isolation' to see each anomaly.","Find the scenario that snapshot isolation fixes but read committed doesn't.","Run the meeting-room scenario under every level. Which levels let both bookings through?"],
quiz:[
{q:"In ACID, 'atomicity' is best described as…",o:["Thread safety","Abortability: all-or-nothing on failure","Durability on disk","One-at-a-time execution"],a:1,w:"It's about what happens on faults mid-transaction, not about concurrency."},
{q:"A backup reads accounts during a transfer and sees money missing. Which anomaly?",o:["Dirty write","Read skew","Lost update","Phantom"],a:1,w:"Different parts read at different points in time; snapshot isolation prevents it."},
{q:"How does MVCC let readers avoid blocking writers?",o:["Readers take shared locks","Keeps multiple committed versions; readers see their snapshot","Writers wait for readers","It uses a single thread"],a:1,w:"Each reader sees the versions committed before it started."},
{q:"Two users both book the last seat after checking it's free. Snapshot isolation…",o:["Prevents it","Allows it (write skew)","Turns it into a deadlock","Turns it into a dirty read"],a:1,w:"Each wrote a different row based on a premise both read — classic write skew."},
{q:"Two-phase locking's main cost is…",o:["Lost updates","Poor and unpredictable performance from blocking","Dirty reads","No support for phantoms"],a:1,w:"Readers block writers and vice versa; deadlocks and long waits occur."},
{q:"SSI is called optimistic because…",o:["It never aborts","It lets transactions proceed and checks for conflicts at commit","It uses big locks","It trusts the app"],a:1,w:"It only aborts when a real conflict on its premises is detected."}
],
gloss:[["Atomicity","All of a transaction's writes happen, or none do."],["Isolation level","How much concurrent transactions can observe of each other."],["Dirty read","Seeing another transaction's uncommitted write."],["Read skew","Seeing different parts of the database at different points in time."],["Snapshot isolation","Each transaction reads from a consistent snapshot."],["MVCC","Multi-version concurrency control: keeping several versions of each row."],["Lost update","A read-modify-write clobbering a concurrent one."],["Write skew","Concurrent transactions each writing based on a premise the other invalidates."],["Phantom","A write that changes the result of another transaction's search query."],["2PL","Two-phase locking: locks acquired during the transaction and released at commit."],["SSI","Serializable snapshot isolation: optimistic detection of stale premises."]]
},
/* ================= 8 ================= */
{n:8,slug:"trouble",title:"The trouble with distributed systems",short:"Faults, networks, clocks",
idea:"In a distributed system anything that can go wrong will — partially and silently. Networks lose messages, clocks lie, and processes pause without noticing.",
sections:[
{id:"partial",h:"Partial failures",b:`<p>A single computer is deterministic: it works or it crashes. A distributed system has <b>partial failures</b>: some parts broken in unpredictable ways while others work. Worse, they're <b>nondeterministic</b> — you may not even know whether something succeeded.</p>
<p>Supercomputers handle faults by stopping the whole job and restarting from a checkpoint. Internet services can't go offline, run on commodity hardware where faults are constant, and talk over IP networks. So we must build reliable systems from unreliable components.</p>`},
{id:"network",h:"Unreliable networks and timeouts",b:`<p>Over an asynchronous packet network, when you send a request and get no reply, you cannot tell whether the request was lost, the remote node crashed, it's just slow, or the <b>reply</b> was lost. The only practical tool is a <b>timeout</b> — which can't tell you what happened.</p>
<ul><li>Network delays are <b>unbounded</b>: queueing at switches, in the OS, in the VM hypervisor, and TCP retransmits all add variable delay.</li>
<li>Short timeouts detect real failures fast but declare healthy-but-slow nodes dead, causing load to shift onto others and possibly cascade.</li>
<li>Telephone circuits reserve bandwidth and have bounded delay; packet networks trade that for efficient use of bursty traffic.</li></ul>
<p>Tune the timeout below and watch the false positives.</p>`,viz:"timeout"},
{id:"clocks",h:"Unreliable clocks",b:`<ul><li><b>Time-of-day clocks</b> return wall-clock time, synchronised with NTP. They can <b>jump backwards</b>, so they're unfit for measuring durations.</li>
<li><b>Monotonic clocks</b> always move forward; use them for elapsed time. Comparing them across machines is meaningless.</li>
<li>Quartz drifts; NTP is limited by network delay; firewalls, leap seconds and VM pauses add errors. Clocks should be read as a <b>confidence interval</b>, not a point.</li></ul>
<div class="callout warn"><b>The silent danger</b>Using timestamps from different machines to order events (last-write-wins) can throw away a write that genuinely happened later, without any error.</div>`,viz:"clocks"},
{id:"pauses",h:"Process pauses",b:`<p>A thread can stop for a surprisingly long time: garbage collection stop-the-world, a VM being suspended or migrated, the OS swapping to disk, a laptop lid closing, I/O stalls. The thread doesn't notice — it resumes and carries on as if no time passed.</p>
<p>That's dangerous for <b>leases</b>: a node checks "my lease is valid for 10 more seconds", pauses for 15, then acts on an expired lease.</p>`},
{id:"truth",h:"Truth is defined by the majority",b:`<p>A node can't trust its own judgement: it may be declared dead by others while it thinks it's fine. Decisions therefore need a <b>quorum</b> — a majority vote. If the majority declares a node dead, it is dead, even if it disagrees.</p>
<p>To make a resource safe from zombies with expired leases, use <b>fencing tokens</b>: every time the lock is granted, the lock service hands out a strictly increasing number, and the storage service rejects any write carrying a token older than one it has already seen.</p>`,viz:"fencing"},
{id:"models",h:"Byzantine faults and system models",b:`<p>Fencing assumes nodes are honest but unreliable. A <b>Byzantine fault</b> is a node that lies — sending corrupted or malicious messages. Byzantine fault-tolerant protocols exist (needed in aerospace or among mutually distrusting parties), but in a datacenter we usually assume no lies, and add cheap defences like checksums and input validation.</p>
<p>To reason about algorithms we pick a <b>system model</b>: timing (synchronous, <b>partially synchronous</b> — realistic — or asynchronous) and node failures (crash-stop, <b>crash-recovery</b> — realistic — or Byzantine). Correctness splits into <b>safety</b> (nothing bad happens; violations are permanent) and <b>liveness</b> (something good eventually happens).</p>`}
],
take:["No reply could mean anything; timeouts can't tell you which.","Use monotonic clocks for durations; distrust timestamps for ordering.","Any process can pause at any moment without knowing.","Majorities decide; fencing tokens stop zombies."],
missions:["Timeout lab: find a timeout with under 1% false positives. How slow is detection then?","Clock lab: increase skew until the later write is lost.","Fencing lab: run with fencing off, then on — note the token that gets rejected."],
quiz:[
{q:"You sent a request and got no response. What do you know?",o:["The node is dead","The request was lost","Nothing certain","The reply was lost"],a:2,w:"The request, the node, or the reply could each be the problem — or it's just slow."},
{q:"Which clock should measure a request's duration?",o:["Time-of-day clock","Monotonic clock","NTP server time","Another node's clock"],a:1,w:"Monotonic clocks never jump backward."},
{q:"Why is last-write-wins with wall-clock timestamps risky?",o:["It's slow","A node with a lagging clock can have its later write discarded","It needs consensus","It uses too much disk"],a:1,w:"Skew makes the 'latest' timestamp not the latest event."},
{q:"A fencing token protects storage by…",o:["Encrypting writes","Rejecting writes with an older token than already seen","Extending leases","Stopping GC"],a:1,w:"Tokens increase monotonically, so a zombie's stale token is rejected."},
{q:"'Partially synchronous' means…",o:["Half the nodes are synchronous","Bounded delays most of the time, with occasional unbounded spikes","No timing assumptions","Clocks are perfect"],a:1,w:"It's the realistic model for most systems."},
{q:"Which is a safety property?",o:["Every request eventually gets a response","No two nodes hold the same lock at once","The system recovers after a crash","Leaders are eventually elected"],a:1,w:"Safety = nothing bad happens; violated at a specific instant."}
],
gloss:[["Partial failure","Some parts of a system failing while others work."],["Timeout","Giving up on a response after a chosen period."],["Unbounded delay","No upper limit on how long a message can take."],["Monotonic clock","A clock guaranteed to move forward, for measuring durations."],["Clock skew","Difference between two machines' clocks."],["Lease","A lock with an expiry time."],["Fencing token","Increasing number issued with a lock, used to reject stale holders."],["Byzantine fault","A node behaving arbitrarily or maliciously."],["Safety vs liveness","Nothing bad happens vs something good eventually happens."]]
},
/* ================= 9 ================= */
{n:9,slug:"consensus",title:"Consistency and consensus",short:"Linearizability & consensus",
idea:"The best tools for fault-tolerant systems are general abstractions: make many copies look like one, order events, and get nodes to agree.",
sections:[
{id:"linear",h:"Linearizability: the illusion of one copy",b:`<p>Eventual consistency is weak: it says nothing about <i>when</i> replicas converge. <b>Linearizability</b> (strong consistency) makes the system behave as if there were one copy of the data and every operation took effect atomically at a single point between its start and end. It's a <b>recency guarantee</b>: once any read has returned a new value, every later read must return it (or newer).</p>
<p>Not the same as serializability: serializability is about transactions touching many objects; linearizability is about the freshness of reads and writes to one object.</p>`},
{id:"uses",h:"When you need it, and what it costs",b:`<ul><li><b>Leader election and locks</b>: every node must agree who holds the lock.</li>
<li><b>Uniqueness constraints</b>: two people can't claim the same username or seat.</li>
<li><b>Cross-channel timing</b>: if a web server stores an image then sends a message to a resizer via a queue, the resizer must see the stored image.</li></ul>
<p>Single-leader replication <i>can</i> be linearizable; consensus algorithms are; multi-leader and most leaderless systems are not. The <b>CAP</b> theorem, read properly: when a network partition happens, you choose between linearizability and availability. Even without partitions, linearizability is slow — its latency tracks network delay — so many systems give it up for performance.</p>`},
{id:"order",h:"Ordering and causality",b:`<p><b>Causality</b> imposes a partial order: a question comes before its answer; a row is created before it's updated. A system that respects it is <b>causally consistent</b> — the strongest model that stays available during partitions. Linearizability implies a <b>total</b> order, which is stronger than needed.</p>
<p><b>Lamport timestamps</b> give a total order consistent with causality cheaply: each node keeps a counter; every event increments it; every message carries the counter; a receiver jumps its counter to the max it has seen, plus one. Ties break by node ID. But the order is only known <i>after the fact</i> — not enough to decide "is this username taken?" right now.</p>`,viz:"lamport"},
{id:"tob",h:"Total order broadcast",b:`<p><b>Total order broadcast</b> delivers messages to all nodes reliably and in the same order. It's exactly what database replication needs (state machine replication) and can implement serializable transactions, locks with fencing tokens, and linearizable storage (append "I claim username X" to the log and read back to see who came first).</p>
<p>Implementing total order broadcast turns out to be equivalent to <b>consensus</b>.</p>`},
{id:"2pc",h:"Atomic commit and two-phase commit",b:`<p>To commit a transaction across several nodes, all must commit or all must abort. <b>Two-phase commit</b> uses a coordinator:</p>
<ol><li><b>Prepare</b>: ask each participant "can you commit?". A "yes" is a promise: it will commit if asked, even after a crash.</li>
<li><b>Commit/abort</b>: if all said yes, the coordinator writes its decision to its log (the point of no return) and tells everyone.</li></ol>
<p>If the coordinator crashes after participants voted yes, they are <b>in doubt</b>: they can't commit or abort alone, and keep holding locks until it recovers. XA transactions across heterogeneous systems inherit these problems and amplify failures.</p>`,viz:"twopc"},
{id:"consensus",h:"Fault-tolerant consensus",b:`<p><b>Consensus</b>: several nodes propose values and decide on one. Properties: <b>uniform agreement</b> (no two decide differently), <b>integrity</b> (decide once), <b>validity</b> (the decided value was proposed), <b>termination</b> (every non-crashed node eventually decides). Termination requires a majority to be alive.</p>
<p>Raft, Paxos, Zab and VSR all work in <b>epochs</b> (terms): a leader is unique within an epoch. To decide, the leader needs votes from a quorum; election and proposal quorums overlap, so a new leader always learns about earlier decisions. Costs: synchronous voting overhead, a fixed majority requirement, and sensitivity to network timeouts (frequent re-elections).</p>
<p>Kill the leader below and watch a new term begin.</p>`,viz:"raft"},
{id:"coord",h:"Coordination services",b:`<p>ZooKeeper and etcd are small, fault-tolerant, consensus-backed stores you don't put application data in. They provide linearizable atomic operations, a totally ordered log, failure detection via sessions, and change notifications — the building blocks for leader election, partition assignment, service discovery and membership.</p>`}
],
take:["Linearizable = behaves like one copy with atomic operations.","CAP: under partition, pick consistency or availability.","Lamport clocks order events causally but can't decide 'now'.","2PC blocks when the coordinator dies; consensus needs a majority."],
missions:["Lamport lab: create a message chain P1→P2→P3 and check the counters only grow.","2PC lab: crash the coordinator after prepare, see 'in doubt', then recover.","Raft lab: kill the leader twice; note how the term number grows."],
quiz:[
{q:"Linearizability is mainly a guarantee about…",o:["Transactions over many objects","Recency of reads and writes on single objects","Disk durability","Partitioning"],a:1,w:"Once a new value has been read, no later read returns the old value."},
{q:"CAP, read properly, says…",o:["Pick any two of three, always","During a network partition, choose linearizability or availability","Partitions are rare","Consistency is impossible"],a:1,w:"Partitions aren't optional; the choice arises only when one happens."},
{q:"Lamport timestamps can't solve 'is this username taken?' because…",o:["They aren't unique","The total order is only known after collecting all events","They need GPS","They're too slow"],a:1,w:"A node can't know whether another node is concurrently claiming the name."},
{q:"After voting 'yes' in 2PC, a participant…",o:["Can abort whenever","Must wait for the coordinator's decision","Commits immediately","Becomes coordinator"],a:1,w:"The yes vote is a promise; until the decision arrives it's in doubt."},
{q:"Consensus algorithms need a majority alive because…",o:["To save bandwidth","Quorums must overlap so decisions can't conflict","Leaders need backups","Clocks need syncing"],a:1,w:"Any two majorities share a node, so earlier decisions are always seen."},
{q:"ZooKeeper-like services are typically used for…",o:["Storing all app data","Leader election, locks, membership","Full-text search","Batch analytics"],a:1,w:"Small amounts of coordination data held in memory and replicated by consensus."}
],
gloss:[["Linearizability","Operations appear atomic on a single copy of the data."],["CAP theorem","Under a partition, choose between linearizability and availability."],["Causal consistency","Respecting the happened-before order of events."],["Lamport timestamp","(counter, node ID) pairs giving a causally consistent total order."],["Total order broadcast","Reliable delivery of messages to all nodes in the same order."],["Two-phase commit","Prepare then commit protocol for atomic commit across nodes."],["In doubt","A 2PC participant that voted yes and awaits the decision."],["Consensus","Getting nodes to agree on one value despite failures."],["Epoch / term","A numbered period in which one leader is unique."]]
},
/* ================= 10 ================= */
{n:10,slug:"batch",title:"Batch processing",short:"Batch processing & MapReduce",
idea:"Take a large, immutable input, run a job over it, produce a new output. Because inputs never change, you can always rerun — mistakes become cheap.",
sections:[
{id:"kinds",h:"Three kinds of systems",b:`<ul><li><b>Services (online)</b>: wait for a request, respond quickly. Measured by response time.</li>
<li><b>Batch processing (offline)</b>: a job over a large bounded input, run periodically. Measured by throughput.</li>
<li><b>Stream processing (near-real-time)</b>: consumes events shortly after they happen — between the two.</li></ul>`},
{id:"unix",h:"Batch processing with Unix tools",b:`<p>You can answer "what are the five most popular pages?" from a web server log with a one-line pipeline of small programs. Sorting handles data larger than memory by spilling to disk, and the chain parallelises across cores.</p>
<p>The <b>Unix philosophy</b> behind it: each program does one thing well; output of one becomes input to another; a <b>uniform interface</b> (files and text lines) lets anything connect to anything; and <b>logic is separate from wiring</b> (programs read stdin and write stdout without caring where they come from). Inputs are never modified, so you can experiment freely.</p>`,viz:"unix"},
{id:"mr",h:"MapReduce and distributed filesystems",b:`<p>MapReduce is the same idea spread across thousands of machines, reading and writing a <b>distributed filesystem</b> like HDFS (shared-nothing storage with replication or erasure coding).</p>
<ol><li><b>Map</b>: called once per input record; emits key-value pairs. Runs near the data ("put the computation near the data").</li>
<li><b>Shuffle</b>: pairs are partitioned by key hash, sorted, and copied to reducers.</li>
<li><b>Reduce</b>: called once per key with all its values; emits output.</li></ol>
<p>Jobs chain into <b>workflows</b> managed by schedulers. Type some text below and watch a word count run.</p>`,viz:"mapreduce"},
{id:"joins",h:"Joins in batch jobs",b:`<ul><li><b>Sort-merge join (reduce-side)</b>: mappers emit records from both datasets keyed by the join key; the shuffle brings matching records together at one reducer, sorted so one side arrives first. No network requests per record.</li>
<li><b>Skew</b>: a hot key (a celebrity) overloads one reducer. Fix by spreading its records over several reducers.</li>
<li><b>Broadcast hash join (map-side)</b>: if one side is small, load it into memory in every mapper.</li>
<li><b>Partitioned hash join</b>: if both sides are partitioned the same way, each mapper joins just its partition.</li></ul>`},
{id:"output",h:"What batch jobs produce",b:`<p>Not reports so much as <b>derived datasets</b>: search indexes, machine-learning features, or key-value stores built as immutable files and bulk-loaded into serving databases. Writing directly into a production database from a job is a bad idea (slow, overloads it, breaks all-or-nothing semantics).</p>
<p>Because inputs are immutable and outputs replace old ones, a buggy job is fixed by rerunning — <b>human fault tolerance</b>. Retries on task failure are safe for the same reason.</p>`},
{id:"beyond",h:"Beyond MapReduce",b:`<p>MapReduce writes every intermediate result to the distributed filesystem — slow and wasteful. <b>Dataflow engines</b> (Spark, Flink, Tez) model a whole workflow as one graph of operators, keep intermediate state in memory or local disk, avoid unnecessary sorts, and start work as soon as input is ready. Fault tolerance comes from recomputing lost pieces from lineage.</p>
<p><b>Graph processing</b> (Pregel / bulk synchronous parallel) iterates: vertices send messages along edges each round until convergence. <b>High-level APIs</b> and declarative query languages let engines optimise joins and use columnar, vectorised execution.</p>`}
],
take:["Immutable inputs make reruns safe — mistakes become cheap.","Map → shuffle (partition + sort) → reduce.","Join by bringing related records to the same place.","Dataflow engines avoid materialising intermediate state."],
missions:["Unix lab: change the field to count status codes instead of URLs.","MapReduce lab: type a sentence with repeated words and follow one word through shuffle.","Write down: which job in your work could be an immutable rerunnable batch job?"],
quiz:[
{q:"Batch jobs are primarily measured by…",o:["Latency","Throughput","Availability","Consistency"],a:1,w:"They process bounded inputs; how much per unit time is what matters."},
{q:"What makes Unix tools composable?",o:["They're written in C","A uniform interface of text streams via stdin/stdout","They use threads","They share memory"],a:1,w:"Any program's output can feed any other's input."},
{q:"The shuffle phase of MapReduce…",o:["Randomises inputs","Partitions mapper output by key, sorts it, copies to reducers","Deletes duplicates","Writes final output"],a:1,w:"It brings all values for a key to the same reducer."},
{q:"One join input is tiny. Best join?",o:["Sort-merge join","Broadcast hash join","Nested loop over the network","Cross join"],a:1,w:"Load the small side into memory in every mapper; no shuffle needed."},
{q:"Why is it bad for a batch job to write directly into a live database?",o:["DBs can't accept writes","It overloads the DB and breaks all-or-nothing job output","It's illegal","Mappers can't connect"],a:1,w:"Better to build new immutable files and swap them in."},
{q:"Dataflow engines beat MapReduce mostly by…",o:["Using SQL","Not writing all intermediate state to the distributed FS","Using bigger machines","Skipping fault tolerance"],a:1,w:"Pipelined operators avoid materialisation and needless sorting."}
],
gloss:[["Batch job","Processes a bounded input to produce an output."],["Mapper","Function emitting key-value pairs per input record."],["Reducer","Function combining all values for one key."],["Shuffle","Partitioning, sorting and transferring mapper output to reducers."],["Sort-merge join","Join performed by bringing matching keys together at reducers."],["Broadcast hash join","Join where a small input is loaded into memory in every mapper."],["Materialisation","Writing intermediate results out to storage."],["Dataflow engine","Engine running a whole workflow as one operator graph (Spark, Flink)."]]
},
/* ================= 11 ================= */
{n:11,slug:"streams",title:"Stream processing",short:"Streams, logs & time",
idea:"A stream is a batch that never ends. Treat data as an unbounded sequence of events, and databases themselves start to look like streams.",
sections:[
{id:"events",h:"Events, producers, consumers",b:`<p>An <b>event</b> is a small, immutable record that something happened, with a timestamp. A <b>producer</b> writes it once; many <b>consumers</b> may process it. Related events form a <b>topic</b> or stream. Polling a database for new events gets expensive; instead we want consumers to be notified.</p>`},
{id:"msg",h:"Messaging systems",b:`<p>Two questions classify any messaging system: <b>what if producers outpace consumers?</b> (drop, buffer, or apply backpressure) and <b>what if nodes crash?</b> (can messages be lost?).</p>
<ul><li>Direct messaging (UDP multicast, webhooks) is fast but loses messages if a consumer is offline.</li>
<li><b>Message brokers</b> (AMQP/JMS-style) buffer messages, delete them once acknowledged, and either <b>load-balance</b> them across consumers or <b>fan out</b> to all. Redelivery after crashes can reorder messages.</li></ul>`},
{id:"logs",h:"Partitioned logs",b:`<p><b>Log-based brokers</b> (Kafka, Kinesis) combine durable storage with low-latency notification: a topic is a set of <b>partitions</b>, each an append-only log. Every message gets a monotonically increasing <b>offset</b> within its partition.</p>
<ul><li>Each partition is consumed by one consumer in a <b>consumer group</b>, so ordering within a partition is preserved; parallelism equals partition count.</li>
<li>The broker just tracks each consumer's committed offset — cheap. After a crash, another consumer resumes from it (some messages may be processed twice).</li>
<li>The log is a bounded ring buffer on disk, often days long, so you can <b>replay</b> old messages to rebuild state or test new code.</li></ul>`,viz:"log"},
{id:"cdc",h:"Databases and streams: change data capture",b:`<p>Most apps keep several systems in sync — database, cache, search index, warehouse. <b>Dual writes</b> (the app writes to each) suffer race conditions and partial failures: two clients' writes can reach the database and the index in different orders, leaving them permanently inconsistent.</p>
<p><b>Change data capture</b> instead makes the database the single leader: its replication log is exposed as a stream, and every derived system applies changes in the same order. Start new consumers from a snapshot, or use <b>log compaction</b> to keep the latest value per key.</p>`,viz:"cdc"},
{id:"es",h:"Event sourcing and immutability",b:`<p><b>Event sourcing</b> stores every change to application state as an immutable event at the level of the application's intent ("seat 14C reserved"), not low-level row updates. Current state is derived by replaying events; snapshots speed that up.</p>
<p>Distinguish <b>commands</b> (requests that may be rejected) from <b>events</b> (validated facts). The mutable state of a database is the <i>integral</i> of the event stream over time; the stream is the derivative of state. Keeping an immutable log gives auditability, easier recovery from bugs, and the freedom to derive many read-optimised views (<b>CQRS</b>). Limits: data churn, and truly deleting data (for privacy) is hard.</p>`},
{id:"uses",h:"What stream processors do",b:`<ul><li><b>Complex event processing</b>: queries stored long-term, data flowing past them, matches emitted.</li>
<li><b>Stream analytics</b>: rates, rolling averages, comparisons over windows (sometimes with probabilistic algorithms).</li>
<li><b>Maintaining materialised views</b>: caches, search indexes kept up to date.</li>
<li><b>Search on streams</b>: alerting when new items match saved searches.</li></ul>`},
{id:"time",h:"Reasoning about time",b:`<p>Events carry an <b>event time</b> (when it happened) but are processed at a <b>processing time</b>. They differ due to queueing, network faults, restarts, or a phone that was offline for hours. Windowing by processing time gives misleading results.</p>
<p>You can't be sure all events for a window have arrived — <b>stragglers</b> can always show up. Either drop them or publish a correction. A <b>watermark</b> estimates "events older than this have probably arrived".</p>
<ul><li><b>Tumbling</b>: fixed-length, non-overlapping.</li><li><b>Hopping</b>: fixed-length, overlapping.</li><li><b>Sliding</b>: all events within some interval of each other.</li><li><b>Session</b>: grouped by activity with gaps of inactivity.</li></ul>`,viz:"windows"},
{id:"joins",h:"Stream joins",b:`<ul><li><b>Stream-stream (window) join</b>: match searches and clicks for the same session within an hour.</li>
<li><b>Stream-table (enrichment)</b>: annotate events with a local copy of a table, kept fresh via CDC.</li>
<li><b>Table-table</b>: maintain a materialised view of a join, e.g. a timeline cache.</li></ul>
<p>All are <b>time-dependent</b>: if the table changes, which version joins with an event? Nondeterminism appears unless each version is identifiable.</p>`},
{id:"ft",h:"Fault tolerance",b:`<p>Batch jobs can just retry; streams never finish. Approaches for <b>exactly-once</b> (better: <i>effectively-once</i>) results:</p>
<ul><li><b>Microbatching</b> or periodic <b>checkpoints</b> of operator state.</li>
<li><b>Atomic commit</b> of outputs, state changes and input offsets together.</li>
<li><b>Idempotent</b> writes (e.g. include the offset so a repeat is detected).</li>
<li>Recoverable state kept in a remote store or replicated locally.</li></ul>`}
],
take:["Log-based brokers keep messages; consumers just move offsets.","CDC beats dual writes: one ordered source of truth.","Event time ≠ processing time; plan for stragglers.","Effectively-once = checkpoints + atomic commit + idempotence."],
missions:["Log lab: produce events, crash a consumer and count reprocessed messages.","CDC lab: run the race in dual-write mode, then in CDC mode.","Window lab: switch between tumbling and hopping windows and watch late events."],
quiz:[
{q:"A log-based broker differs from AMQP-style brokers because…",o:["It deletes messages on ack","It keeps messages and consumers track offsets","It has no partitions","It only does fan-out"],a:1,w:"Durable log + offsets enables replay and cheap tracking."},
{q:"Parallelism in a consumer group is limited by…",o:["Number of producers","Number of partitions","Message size","Number of brokers"],a:1,w:"Each partition goes to only one consumer in the group."},
{q:"Why do dual writes cause inconsistency?",o:["They are slow","Concurrent writes can arrive in different orders at each system","They need 2PC","Caches are volatile"],a:1,w:"Without a single ordering, systems can end up disagreeing permanently."},
{q:"A phone buffers events offline for 3 hours, then uploads. Its events have…",o:["Late processing time, early event time","Early processing time","Wrong offsets","No timestamps"],a:0,w:"They happened hours ago (event time) but are processed now."},
{q:"Fixed 1-minute windows that don't overlap are…",o:["Hopping","Sliding","Tumbling","Session"],a:2,w:"Tumbling windows tile time without overlap."},
{q:"Which helps achieve effectively-once processing?",o:["Random retries","Idempotent writes and checkpointing","Bigger buffers","Disabling acks"],a:1,w:"Redone work then has no duplicate effect."}
],
gloss:[["Event","Immutable record that something happened at some time."],["Topic","A named stream of related events."],["Offset","Position of a message within a log partition."],["Consumer group","Consumers sharing partitions of a topic."],["Change data capture","Exposing a database's writes as a stream."],["Event sourcing","Storing state changes as immutable, intent-level events."],["Event time","When the event actually occurred."],["Processing time","When the event is processed."],["Watermark","An estimate that older events have all arrived."],["Tumbling window","Fixed-size, non-overlapping time window."],["Idempotent write","A write whose repetition has no further effect."]]
}
];

window.SCENARIOS=[
{t:"A URL shortener for 50M links",q:"Reads outnumber writes 100:1, links never change, and users are global. Which storage, replication and partitioning would you choose?",a:"Immutable key→value data with heavy reads: a hash-partitioned key-value store (fixed number of partitions) with asynchronous follower replicas in each region. Reads can hit any replica — lag is harmless because a link never changes after creation, except right after creation (serve the creator's read from the leader for read-your-writes). Add a cache in front for the hottest links."},
{t:"Seat booking for concerts",q:"Two fans must never get the same seat, and the system must survive a node failure.",a:"This is a uniqueness constraint, which needs linearizability. Options: a single-leader database with serializable transactions (or materialise a row per seat and SELECT … FOR UPDATE), backed by consensus-based failover; or route all writes for one event to one partition and process them serially. Snapshot isolation alone allows write skew on 'is the seat free?'."},
{t:"Analytics over 2 years of click events",q:"Analysts want ad-hoc aggregate queries over billions of events.",a:"Copy events (via CDC or a log) into a warehouse with a star schema, stored column-oriented and sorted by date, then product. Compression and reading only the needed columns make scans fast; materialised views for the most common rollups."},
{t:"Keeping search in sync with the database",q:"The product team writes to Postgres and Elasticsearch from the app, and they keep drifting apart.",a:"Stop dual writes. Use change data capture from the database's replication log into a log-based broker, and have an indexer consume it in order. Start the indexer from a snapshot plus log offset, and make indexing idempotent so restarts are safe."},
{t:"A metrics service where p99 latency spikes",q:"The median is fine but p99 doubles under load, and each page calls 30 backends.",a:"Tail amplification: with 30 parallel calls, the page sees the slowest. Measure percentiles client-side, reduce fan-out, use hedged requests for stragglers, look for GC pauses and head-of-line blocking, and check whether compaction (LSM) or a hot partition is behind the slow calls."},
{t:"Distributed lock for a nightly job",q:"Only one worker may run the export; a previous incident had two running after a long GC pause.",a:"Leases alone aren't enough because processes pause. Get the lock from a consensus-backed coordination service (ZooKeeper/etcd) that issues a fencing token, and make the storage the job writes to reject writes with a stale token."}
];
