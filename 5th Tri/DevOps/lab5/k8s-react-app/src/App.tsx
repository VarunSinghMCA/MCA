function App() {
  const version = import.meta.env.VITE_APP_VERSION ?? 'dev'

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
      <div className="text-center space-y-4 p-8 rounded-2xl bg-slate-800 shadow-xl">
        <h1 className="text-4xl font-bold">Hello from Kubernetes 🚀</h1>
        <p className="text-slate-300">React + TypeScript + Tailwind + Vite</p>
        <span className="inline-block rounded-full bg-emerald-500 px-4 py-1 text-sm font-semibold">
          Version {version}
        </span>
      </div>
    </main>
  )
}

export default App