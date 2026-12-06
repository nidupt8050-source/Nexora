import { useState, useCallback } from 'react'
import {
  BrainCircuit,
  FileText,
  UploadCloud,
  GraduationCap,
  BriefcaseBusiness,
  Sparkles,
  LoaderCircle,
  BookOpen,
  Lightbulb,
  ListChecks,
  AlertCircle,
  CheckCircle2,
  Network,
  BarChart3,
  Layers,
  HelpCircle
} from 'lucide-react'

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

const API_URL = 'https://nexora-qpmt.onrender.com'
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

function App() {
  const [mode, setMode] = useState('study')
  const [file, setFile] = useState(null)
  const [summary, setSummary] = useState(null)
  const [visuals, setVisuals] = useState(null)
  const [activeTab, setActiveTab] = useState('summary')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Flashcard & Quiz state
  const [flashcards, setFlashcards] = useState([])
  const [currentCard, setCurrentCard] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [quizQuestions, setQuizQuestions] = useState([])
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)

  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  )

  function handleFileChange(event) {
    const selectedFile = event.target.files?.[0]
    setError('')
    setSuccess('')
    setSummary(null)
    setVisuals(null)
    setNodes([])
    setEdges([])
    setFlashcards([])
    setQuizQuestions([])
    setQuizSubmitted(false)

    if (!selectedFile) return

    const allowedTypes = ['.pdf', '.docx']
    const extension = selectedFile.name
      .substring(selectedFile.name.lastIndexOf('.'))
      .toLowerCase()

    if (!allowedTypes.includes(extension)) {
      setError('Please select a PDF or DOCX file.')
      setFile(null)
      event.target.value = ''
      return
    }

    if (selectedFile.size > 20 * 1024 * 1024) {
      setError('File size must not exceed 20 MB.')
      setFile(null)
      event.target.value = ''
      return
    }

    setFile(selectedFile)
  }

  async function handleSummarize() {
    if (!file) {
      setError('Please select a document first.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')
    setSummary(null)
    setVisuals(null)
    setFlashcards([])
    setQuizQuestions([])

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('mode', mode)

      const response = await fetch(`${API_URL}/api/documents/summarize`, {
        method: 'POST',
        body: formData
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.detail || 'Document processing failed.')
      }

      setSummary(result.summary)
      setSuccess('Document analysed successfully!')

      // Flashcards from definitions
      if (result.summary.definitions?.length > 0) {
        const cards = result.summary.definitions.map(def => ({
          front: def.term,
          back: def.meaning
        }))
        setFlashcards(cards)
        setCurrentCard(0)
        setFlipped(false)
      }

      // Real quiz questions from AI
      if (result.summary.quiz_questions?.length > 0) {
        const questions = result.summary.quiz_questions.map((q, i) => ({
          id: i,
          question: q.question,
          options: q.options,
          correct: q.correct_index,
          explanation: q.explanation
        }))
        setQuizQuestions(questions)
        setQuizAnswers({})
        setQuizSubmitted(false)
      }

      await fetchVisuals(result.summary)
    } catch (err) {
      setError(err.message || 'Unable to connect to the backend.')
    } finally {
      setLoading(false)
    }
  }

  async function fetchVisuals(summaryData) {
    try {
      const res = await fetch(`${API_URL}/api/visualizations/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(summaryData)
      })

      const data = await res.json()
      console.log('Visuals response:', data)

      if (res.ok && data.visualizations) {
        setVisuals(data.visualizations)
        buildMindMap(data.visualizations)
      }
    } catch (err) {
      console.error('Visual recommendation failed', err)
    }
  }

  function buildMindMap(visualizations) {
    const recommendations = visualizations?.recommendations || []
    const mindMap = recommendations.find(v => v.visual_type === 'mind_map')

    if (!mindMap?.data?.nodes) {
      setNodes([])
      setEdges([])
      return
    }

    const flowNodes = mindMap.data.nodes.map((node, index) => ({
      id: String(node.id || `node-${index}`),
      position: { 
        x: (index % 3) * 250, 
        y: Math.floor(index / 3) * 140 
      },
      data: { label: node.label || node.topic || 'Topic' },
      style: {
        background: index === 0 ? '#2563eb' : '#ffffff',
        color: index === 0 ? '#ffffff' : '#1e293b',
        border: '1px solid #cbd5e1',
        borderRadius: 12,
        padding: '10px 14px',
        fontSize: 13,
        fontWeight: 500,
        minWidth: 120,
        textAlign: 'center'
      }
    }))

    const flowEdges = (mindMap.data.edges || []).map((edge, index) => ({
      id: String(edge.id || `edge-${index}`),
      source: String(edge.source),
      target: String(edge.target),
      animated: true,
      style: { stroke: '#94a3b8', strokeWidth: 2 }
    }))

    setNodes(flowNodes)
    setEdges(flowEdges)
  }

  const charts = visuals?.recommendations?.filter((v) =>
    ['bar_chart', 'line_chart', 'pie_chart'].includes(v.visual_type)
  ) || []

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2 text-white">
              <BrainCircuit size={25} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Nexora</h1>
              <p className="text-xs text-slate-500">Understand documents. Learn smarter.</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <section className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
            <Sparkles size={16} />
            Visual learning assistant
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Turn documents into <span className="text-blue-600">visual insights</span>
          </h2>
        </section>

        <section className="mb-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <button
              onClick={() => setMode('study')}
              className={`rounded-2xl border p-5 text-left transition ${
                mode === 'study'
                  ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-100'
                  : 'border-slate-200 bg-white hover:border-blue-300'
              }`}
            >
              <GraduationCap size={28} className="mb-3 text-blue-600" />
              <h4 className="font-bold">Study Mode</h4>
              <p className="mt-1 text-sm text-slate-500">Concepts, definitions, revision</p>
            </button>
            <button
              onClick={() => setMode('work')}
              className={`rounded-2xl border p-5 text-left transition ${
                mode === 'work'
                  ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-100'
                  : 'border-slate-200 bg-white hover:border-blue-300'
              }`}
            >
              <BriefcaseBusiness size={28} className="mb-3 text-blue-600" />
              <h4 className="font-bold">Work Mode</h4>
              <p className="mt-1 text-sm text-slate-500">Findings, numbers, decisions</p>
            </button>
          </div>
        </section>

        <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <FileText size={23} />
            </div>
            <div>
              <h3 className="font-bold">Upload your document</h3>
              <p className="text-sm text-slate-500">PDF or DOCX · max 20 MB</p>
            </div>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center transition hover:border-blue-400 hover:bg-blue-50">
            <UploadCloud size={38} className="mb-3 text-blue-600" />
            <span className="font-semibold">
              {file ? 'Document selected' : 'Choose a document'}
            </span>
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {file && (
            <div className="mt-4 flex items-center justify-between rounded-lg bg-blue-50 p-4">
              <div className="flex items-center gap-3">
                <FileText className="text-blue-600" />
                <div>
                  <p className="text-sm font-semibold">{file.name}</p>
                  <p className="text-xs text-slate-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setFile(null)
                  setSummary(null)
                  setVisuals(null)
                  setNodes([])
                  setEdges([])
                  setFlashcards([])
                  setQuizQuestions([])
                }}
                className="text-sm text-red-500"
              >
                Remove
              </button>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              <CheckCircle2 size={18} />
              {success}
            </div>
          )}

          <button
            onClick={handleSummarize}
            disabled={!file || loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? (
              <>
                <LoaderCircle size={20} className="animate-spin" />
                Analysing document...
              </>
            ) : (
              <>
                <Sparkles size={20} />
                Generate Visual Summary
              </>
            )}
          </button>
        </section>

        {summary && (
          <section>
            <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200">
              <button onClick={() => setActiveTab('summary')} className={`px-4 py-2 text-sm font-medium ${activeTab === 'summary' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>
                Summary
              </button>
              <button onClick={() => setActiveTab('mindmap')} className={`flex items-center gap-1 px-4 py-2 text-sm font-medium ${activeTab === 'mindmap' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>
                <Network size={16} /> Mind Map
              </button>
              <button onClick={() => setActiveTab('charts')} className={`flex items-center gap-1 px-4 py-2 text-sm font-medium ${activeTab === 'charts' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>
                <BarChart3 size={16} /> Charts
              </button>
              <button onClick={() => setActiveTab('flashcards')} className={`flex items-center gap-1 px-4 py-2 text-sm font-medium ${activeTab === 'flashcards' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>
                <Layers size={16} /> Flashcards
              </button>
              <button onClick={() => setActiveTab('quiz')} className={`flex items-center gap-1 px-4 py-2 text-sm font-medium ${activeTab === 'quiz' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>
                <HelpCircle size={16} /> Quiz
              </button>
            </div>

            {activeTab === 'summary' && (
              <div className="space-y-5">
                <h2 className="text-2xl font-bold">{summary.title}</h2>
                <div className="rounded-2xl border bg-white p-6">
                  <h3 className="mb-2 font-bold">Main Topic</h3>
                  <p>{summary.main_topic}</p>
                </div>
                <div className="rounded-2xl border bg-white p-6">
                  <div className="mb-3 flex items-center gap-2">
                    <BookOpen className="text-blue-600" />
                    <h3 className="font-bold">Summary</h3>
                  </div>
                  <p className="leading-7">{summary.short_summary}</p>
                </div>
                <div className="rounded-2xl border bg-white p-6">
                  <div className="mb-3 flex items-center gap-2">
                    <ListChecks className="text-blue-600" />
                    <h3 className="font-bold">Key Points</h3>
                  </div>
                  <ul className="space-y-2">
                    {summary.key_points?.map((point, i) => (
                      <li key={i} className="flex gap-2">
                        <CheckCircle2 size={18} className="mt-0.5 text-green-600" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                {summary.definitions?.length > 0 && (
                  <div className="rounded-2xl border bg-white p-6">
                    <div className="mb-3 flex items-center gap-2">
                      <Lightbulb className="text-amber-500" />
                      <h3 className="font-bold">Definitions</h3>
                    </div>
                    {summary.definitions.map((def, i) => (
                      <div key={i} className="mb-3">
                        <h4 className="font-semibold">{def.term}</h4>
                        <p className="text-sm text-slate-600">{def.meaning}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'mindmap' && (
              <div className="rounded-2xl border bg-white p-4">
                <h3 className="mb-4 font-bold">Concept Map</h3>
                <div style={{ height: 500 }}>
                  <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} fitView>
                    <Background />
                    <Controls />
                    <MiniMap />
                  </ReactFlow>
                </div>
                {nodes.length === 0 && <p className="mt-4 text-center text-sm text-slate-500">No mind map was recommended.</p>}
              </div>
            )}

            {activeTab === 'charts' && (
              <div className="space-y-8">
                {charts.length === 0 ? (
                  <p className="text-center text-slate-500">No numerical charts were recommended.</p>
                ) : (
                  charts.map((chart, index) => {
                    const data = chart.data?.labels?.map((label, i) => ({
                      name: label,
                      value: chart.data.values?.[i] || 0
                    })) || []

                    return (
                      <div key={index} className="rounded-2xl border bg-white p-6">
                        <h3 className="mb-1 font-bold">{chart.title}</h3>
                        <p className="mb-4 text-sm text-slate-500">{chart.reason}</p>
                        <ResponsiveContainer width="100%" height={300}>
                          {chart.visual_type === 'bar_chart' && (
                            <BarChart data={data}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Bar dataKey="value" fill="#3b82f6" />
                            </BarChart>
                          )}
                          {chart.visual_type === 'line_chart' && (
                            <LineChart data={data}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="name" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} />
                            </LineChart>
                          )}
                          {chart.visual_type === 'pie_chart' && (
                            <PieChart>
                              <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                                {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                              </Pie>
                              <Tooltip />
                              <Legend />
                            </PieChart>
                          )}
                        </ResponsiveContainer>
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {activeTab === 'flashcards' && (
              <div className="flex flex-col items-center">
                {flashcards.length === 0 ? (
                  <p className="text-slate-500">No flashcards available.</p>
                ) : (
                  <>
                    <div onClick={() => setFlipped(!flipped)} className="relative h-64 w-full max-w-md cursor-pointer rounded-2xl border bg-white p-8 shadow-lg">
                      <div className="flex h-full items-center justify-center text-center">
                        {!flipped ? (
                          <div>
                            <p className="text-sm text-slate-500">Term</p>
                            <h3 className="mt-2 text-xl font-bold">{flashcards[currentCard]?.front}</h3>
                          </div>
                        ) : (
                          <div>
                            <p className="text-sm text-slate-500">Definition</p>
                            <p className="mt-2 text-lg">{flashcards[currentCard]?.back}</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="mt-6 flex items-center gap-4">
                      <button onClick={() => { setCurrentCard(c => Math.max(0, c - 1)); setFlipped(false) }} disabled={currentCard === 0} className="rounded-lg border px-4 py-2 disabled:opacity-40">Previous</button>
                      <span className="text-sm">{currentCard + 1} / {flashcards.length}</span>
                      <button onClick={() => { setCurrentCard(c => Math.min(flashcards.length - 1, c + 1)); setFlipped(false) }} disabled={currentCard === flashcards.length - 1} className="rounded-lg border px-4 py-2 disabled:opacity-40">Next</button>
                    </div>
                    <p className="mt-3 text-sm text-slate-500">Click the card to flip</p>
                  </>
                )}
              </div>
            )}

            {activeTab === 'quiz' && (
              <div className="space-y-6">
                {quizQuestions.length === 0 ? (
                  <p className="text-slate-500">No quiz available for this document.</p>
                ) : (
                  <>
                    {quizQuestions.map((q, idx) => (
                      <div key={q.id} className="rounded-2xl border bg-white p-6">
                        <p className="font-semibold">{idx + 1}. {q.question}</p>
                        <div className="mt-3 space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const isSelected = quizAnswers[q.id] === optIdx
                            const isCorrect = optIdx === q.correct
                            const showResult = quizSubmitted

                            let optionStyle = "flex items-center gap-2 rounded-lg p-2"
                            if (showResult) {
                              if (isCorrect) optionStyle += " bg-green-50 text-green-800"
                              else if (isSelected && !isCorrect) optionStyle += " bg-red-50 text-red-800"
                            }

                            return (
                              <label key={optIdx} className={optionStyle}>
                                <input
                                  type="radio"
                                  name={`q-${q.id}`}
                                  checked={isSelected}
                                  onChange={() => setQuizAnswers(prev => ({ ...prev, [q.id]: optIdx }))}
                                  disabled={quizSubmitted}
                                />
                                <span>{opt}</span>
                              </label>
                            )
                          })}
                        </div>
                        {quizSubmitted && (
                          <p className="mt-3 text-sm text-slate-600">
                            <strong>Explanation:</strong> {q.explanation}
                          </p>
                        )}
                      </div>
                    ))}

                    {!quizSubmitted ? (
                      <button onClick={() => setQuizSubmitted(true)} className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white">
                        Submit Quiz
                      </button>
                    ) : (
                      <div className="rounded-xl bg-green-50 p-4 text-green-800">
                        Quiz submitted! Review the correct answers above.
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default App