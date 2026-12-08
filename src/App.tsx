import { useEffect, useReducer } from 'react'

type Direction = '↑' | '→' | '↓' | '←'
type Phase = 'intro' | 'playing' | 'paused' | 'won' | 'lost'
type State = {
  phase: Phase
  remaining: number
  lastTick: number
  step: number
  energy: number[]
  frequency: number
  docking: Direction[]
  meteor: boolean
  message: string
}
type Action =
  | { type: 'start' | 'restart' | 'pause' | 'resume' | 'tick' | 'meteor' | 'tune'; now: number }
  | { type: 'switch'; value: number; now: number }
  | { type: 'frequency'; value: number; now: number }
  | { type: 'direction'; value: Direction; now: number }

const initial: State = {
  phase: 'intro', remaining: 120_000, lastTick: 0, step: 0,
  energy: [], frequency: 0, docking: [], meteor: false,
  message: 'Houston, temos um pequeno problema. Sou uma capivara. Não tenho polegares.',
}
const energySequence = [2, 1, 3]
const dockingSequence: Direction[] = ['↑', '→', '↓', '←']
const steps = ['Energia', 'Comunicação', 'Acoplamento']

function reducer(state: State, action: Action): State {
  if (action.type === 'start' || action.type === 'restart') {
    return { ...initial, phase: 'playing', lastTick: action.now }
  }
  if (action.type === 'resume' && state.phase === 'paused') {
    return { ...state, phase: 'playing', lastTick: action.now }
  }
  if (state.phase !== 'playing') return state

  const remaining = Math.max(0, state.remaining - Math.max(0, action.now - state.lastTick))
  state = { ...state, remaining, lastTick: action.now }
  if (remaining === 0) return { ...state, phase: 'lost' }

  switch (action.type) {
    case 'tick':
      return state
    case 'pause':
      return { ...state, phase: 'paused' }
    case 'meteor': {
      if (state.meteor) return state
      const afterMeteor = Math.max(0, remaining - 10_000)
      return { ...state, meteor: true, remaining: afterMeteor, phase: afterMeteor === 0 ? 'lost' : 'playing', message: 'Meteoros! Meu seguro cobre isso, né?' }
    }
    case 'switch': {
      if (state.step !== 0) return state
      const correct = action.value === energySequence[state.energy.length]
      const energy = correct ? [...state.energy, action.value] : []
      return energy.length === energySequence.length
        ? { ...state, energy, step: 1, message: 'Energia restaurada! Meus pelos estão até arrepiados.' }
        : { ...state, energy, message: correct ? 'Boa! Continue nessa ordem.' : 'Ops! Vamos tentar a sequência de energia de novo.' }
    }
    case 'frequency':
      return state.step === 1 ? { ...state, frequency: action.value } : state
    case 'tune':
      if (state.step !== 1) return state
      return state.frequency === 42
        ? { ...state, step: 2, message: 'Alô, Terra? Aqui é a capivara mais conectada da galáxia!' }
        : { ...state, message: 'Só escuto estática. Experimente a frequência 42!' }
    case 'direction': {
      if (state.step !== 2) return state
      const correct = action.value === dockingSequence[state.docking.length]
      const docking = correct ? [...state.docking, action.value] : []
      return docking.length === dockingSequence.length
        ? { ...state, docking, step: 3, phase: 'won', message: 'Missão cumprida. Agora podemos discutir meu adicional de insalubridade?' }
        : { ...state, docking, message: correct ? 'Estamos chegando! Continue a manobra.' : 'Quase! Vamos começar a manobra novamente.' }
    }
  }
  return state
}

function Capybara() {
  return (
    <svg viewBox="0 0 300 300" className="capybara" role="img" aria-label="Paçoca, uma capivara astronauta">
      <circle cx="150" cy="145" r="127" fill="#b9f4e5" opacity=".14" />
      <circle cx="150" cy="145" r="105" fill="#d7f8ee" stroke="#fff4dd" strokeWidth="8" />
      <path d="M75 240c5-38 34-56 75-56s70 18 75 56v17H75z" fill="#f2f1e8" stroke="#345758" strokeWidth="5" />
      <path d="M113 202h74l12 51h-98z" fill="#e1a95e" />
      <circle cx="116" cy="91" r="19" fill="#98613e" />
      <circle cx="184" cy="91" r="19" fill="#98613e" />
      <path d="M83 146c0-43 27-66 67-66s67 23 67 66v25c0 34-29 54-67 54s-67-20-67-54z" fill="#b77b50" stroke="#70482f" strokeWidth="4" />
      <ellipse cx="150" cy="166" rx="43" ry="31" fill="#d39a6a" />
      <circle cx="119" cy="140" r="5" fill="#302b28" />
      <circle cx="181" cy="140" r="5" fill="#302b28" />
      <ellipse cx="150" cy="158" rx="13" ry="9" fill="#49352c" />
      <path d="M150 167v9m-13 3c7 7 19 7 26 0" fill="none" stroke="#70482f" strokeWidth="3" strokeLinecap="round" />
      <path d="M93 239h114" stroke="#345758" strokeWidth="5" strokeLinecap="round" />
      <circle cx="150" cy="240" r="9" fill="#ee795e" stroke="#345758" strokeWidth="3" />
      <path d="M78 77l-9-13m-7 26-15-5m177-8 9-13m7 26 15-5" stroke="#f6c96b" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

function App() {
  const [state, dispatch] = useReducer(reducer, initial)
  const send = (action: Omit<Extract<Action, { type: 'start' | 'restart' | 'pause' | 'resume' | 'tick' | 'meteor' | 'tune' }>, 'now'>) =>
    dispatch({ ...action, now: performance.now() })

  useEffect(() => {
    if (state.phase !== 'playing') return
    const timer = window.setInterval(() => dispatch({ type: 'tick', now: performance.now() }), 100)
    return () => window.clearInterval(timer)
  }, [state.phase])

  useEffect(() => {
    if (state.phase !== 'playing' || state.step !== 2) return
    const directions: Record<string, Direction> = { ArrowUp: '↑', ArrowRight: '→', ArrowDown: '↓', ArrowLeft: '←' }
    const onKeyDown = (event: KeyboardEvent) => {
      const direction = directions[event.key]
      if (!direction || event.repeat) return
      event.preventDefault()
      dispatch({ type: 'direction', value: direction, now: performance.now() })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [state.phase, state.step])

  const seconds = Math.ceil(state.remaining / 1000)
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  const playing = state.phase === 'playing'

  return (
    <main className="page">
      <div className="stars" aria-hidden="true" />
      <div className="shell">
        <header className="header">
          <a className="brand" href="#inicio"><span className="brand-icon">✳</span> ESTAÇÃO CAPIVARA <span className="brand-small">/ OPERAÇÃO RESGATE</span></a>
          <span className="header-tag"><span /> TRANSMISSÃO AO VIVO</span>
        </header>

        <section className="hero" id="inicio">
          <div className="hero-copy">
            <p className="eyebrow"><span>✦</span> UMA AVENTURA FORA DESTE MUNDO</p>
            <h1>Missão <em>Paçoca</em><span className="title-dot">.</span></h1>
            <p className="intro">Uma capivara no espaço. Uma missão de resgate. <strong>Vocês no comando.</strong></p>
            <div className="speech"><span className="speech-icon">❝</span><p aria-live="polite">{state.message}</p></div>
            {state.phase === 'intro' && (
              <div className="start-area">
                <button className="primary" onClick={() => send({ type: 'start' })}>Iniciar missão <span>↗</span></button>
                <span>◷ &nbsp; 2 minutos para o resgate</span>
              </div>
            )}
          </div>
          <div className="illustration">
            <span className="orbit orbit-one" /><span className="orbit orbit-two" />
            <Capybara />
            <span className="astro-label"><span>●</span> PAÇOCA <small>ASTRONAUTA EM APUROS</small></span>
          </div>
        </section>

        {state.phase !== 'intro' && (
          <section className="mission" aria-label="Painel da missão">
            <div className="mission-top">
              <div><p className="eyebrow">CENTRAL DE CONTROLE</p><h2>{state.phase === 'won' ? 'Paçoca está a salvo!' : state.phase === 'lost' ? 'Tempo esgotado!' : state.phase === 'paused' ? 'Missão pausada' : 'Hora de trazer Paçoca para casa'}</h2></div>
              <div className={`timer ${seconds <= 20 ? 'urgent' : ''}`} aria-label={`Tempo restante: ${Math.floor(seconds / 60)} minutos e ${seconds % 60} segundos`}><span>◷ TEMPO RESTANTE</span><strong>{clock}</strong></div>
            </div>

            <div className="progress-heading"><span>PROGRESSO DA MISSÃO</span><strong>{state.step} de 3 desafios</strong></div>
            <div className="progress" role="progressbar" aria-label="Progresso da missão" aria-valuemin={0} aria-valuemax={3} aria-valuenow={state.step}><span style={{ width: `${state.step / 3 * 100}%` }} /></div>
            <div className="step-list">{steps.map((step, index) => <span className={index < state.step ? 'complete' : index === state.step ? 'current' : ''} key={step}><b>{index < state.step ? '✓' : `0${index + 1}`}</b> {step}</span>)}</div>

            {state.phase === 'won' ? (
              <div className="result">
                <div className="confetti" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${5 + i * 6}%`, animationDelay: `${i % 5 * .15}s` }} />)}</div>
                <span className="result-icon">✦</span><h3>Resgate concluído!</h3><p>A tripulação inteira agradece. Paçoca voltou para casa.</p>
                <button className="primary" onClick={() => send({ type: 'restart' })}>Jogar novamente ↗</button>
              </div>
            ) : state.phase === 'lost' ? (
              <div className="result"><span className="result-icon">☄</span><h3>Não foi desta vez!</h3><p>Paçoca ainda precisa da sua ajuda. Vamos tentar de novo?</p><button className="primary" onClick={() => send({ type: 'restart' })}>Nova tentativa ↗</button></div>
            ) : (
              <>
                <div className="challenge">
                  {state.phase === 'paused' ? <div className="paused-message"><h3>Pausa para respirar.</h3><p>O cronômetro está parado. Retome quando a tripulação estiver pronta.</p></div> : state.step === 0 ? (
                    <><div className="challenge-copy"><span className="challenge-number">01 / ENERGIA</span><h3>Precisamos de energia!</h3><p>Ative os interruptores na ordem <strong>2 → 1 → 3</strong> para religar a nave.</p><span className="hint">SEQUÊNCIA: {state.energy.length} / 3</span></div><div className="switches">{[1, 2, 3].map(n => <button key={n} className={`switch ${state.energy.includes(n) ? 'active' : ''}`} onClick={() => dispatch({ type: 'switch', value: n, now: performance.now() })} aria-label={`Interruptor ${n}`}><span className="switch-light" /><span className="switch-lever" /><b>0{n}</b></button>)}</div></>
                  ) : state.step === 1 ? (
                    <><div className="challenge-copy"><span className="challenge-number">02 / COMUNICAÇÃO</span><h3>Alô, planeta Terra?</h3><p>Sintonize o rádio na frequência <strong>42</strong> para falar com a base.</p><span className="hint">AJUSTE O SINAL</span></div><div className="radio"><label htmlFor="frequency">FREQUÊNCIA <strong>{state.frequency}</strong></label><input id="frequency" type="range" min="0" max="100" value={state.frequency} onChange={event => dispatch({ type: 'frequency', value: Number(event.target.value), now: performance.now() })} /><div className="range-labels"><span>0</span><span>100</span></div><button className="secondary" onClick={() => send({ type: 'tune' })}>Sintonizar</button></div></>
                  ) : (
                    <><div className="challenge-copy"><span className="challenge-number">03 / ACOPLAMENTO</span><h3>Na direção de casa.</h3><p>Repita a sequência <strong>↑ → → → ↓ → ←</strong> (cima, direita, baixo, esquerda) usando os botões ou as setas do teclado.</p><span className="hint">MANOBRA: {state.docking.length} / 4</span></div><div className="directions" aria-label="Controles de direção">{(['↑', '←', '↓', '→'] as Direction[]).map(d => <button key={d} className={`direction direction-${d === '↑' ? 'up' : d === '←' ? 'left' : d === '↓' ? 'down' : 'right'}`} aria-label={{ '↑': 'Cima', '→': 'Direita', '↓': 'Baixo', '←': 'Esquerda' }[d]} onClick={() => dispatch({ type: 'direction', value: d, now: performance.now() })}>{d}</button>)}</div></>
                  )}
                </div>
                {state.meteor && <p className="meteor-alert" role="status">☄️ Chuva de meteoros! 10 segundos a menos, mas o progresso continua salvo.</p>}
                <div className="controls"><button className="meteor-button" onClick={() => send({ type: 'meteor' })} disabled={!playing || state.meteor}>☄️ Chuva de meteoros <small>{state.meteor ? 'JÁ UTILIZADA' : '−10 SEGUNDOS · UMA VEZ'}</small></button><div className="control-actions"><button className="text-button" onClick={() => send({ type: playing ? 'pause' : 'resume' })}>{playing ? 'Ⅱ Pausar' : '▶ Retomar'}</button><button className="text-button" onClick={() => send({ type: 'restart' })}>↻ Reiniciar</button></div></div>
              </>
            )}
          </section>
        )}
        {state.phase === 'intro' && <div className="briefing"><span>✳</span><p><strong>A MISSÃO</strong> A plateia decide, você assume os controles e juntos trazem Paçoca de volta.</p><span className="briefing-end">BOA SORTE, TRIPULAÇÃO ↗</span></div>}
        <footer><span>✳ ESTAÇÃO CAPIVARA</span><span>FEITO NA TERRA, PARA ALÉM DELA.</span><span>MISSÃO 001 / 001</span></footer>
      </div>
    </main>
  )
}

export { App }
