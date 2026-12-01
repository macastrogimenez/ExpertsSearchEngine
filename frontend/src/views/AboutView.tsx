export default function AboutView() {
  return (
    <main>
      <section className="grid grid-cols-6 gap-4 py-12">
        <h1 className="col-span-2 col-start-2 text-2xl font-semibold">Keyword search </h1>
        <p className="col-span-4 col-start-2">
          Keyword search uses BM25 to rank documents by the search terms they
          contain. Rare terms count more, repeated matches give diminishing
          returns, and the score accounts for document length.
        </p>
        <h1 className="col-span-2 col-start-2 text-2xl font-semibold">Semantic search</h1>
        <p className="col-span-4 col-start-2">
          Semantic search turns queries and documents into embeddings, which are
          vectors that represent meaning. A k-nearest neighbors (KNN) search finds
          the document vectors closest to the query vector. This can surface
          results that use different words, such as “car repair” for “fix my automobile.”
        </p>
        <h1 className="col-span-2 col-start-2 text-2xl font-semibold">GAIdance Agent</h1>
        <p className="col-span-4 col-start-2">
          The user's query is read by the agent and semantic search is triggered by it. The results 
          are aggregated by expert through the backend and a list of experts with relevant documents is returned to the agent.
          Such list provides enough context to the agent so this can use it to answer the user's query.
        </p>
      </section>
    </main>
  )
}
