import React, { useEffect, useRef, useState } from 'react'
import TempChart from './TempChart'
import type { WSData, HistoryPoint } from './types'
import './index.css'
import FanChart from './FanChart'

const ESP32_HOST = '10.217.104.184'
const WS_URL = `ws://${ESP32_HOST}:81`
const API_URL = `http://${ESP32_HOST}`

const App: React.FC = () => {
	const [temp, setTemp] = useState<number | null>(null)
	const [hum, setHum] = useState<number | null>(null)
	const [fan, setFan] = useState<number>(0)
	const [target, setTarget] = useState<number>(25)
	const [isAuto, setIsAuto] = useState<boolean>(true)
	const [connected, setConnected] = useState<boolean>(false)
	const [history, setHistory] = useState<HistoryPoint[]>([])
	const [manualFan, setManualFan] = useState<number>(0)

	const wsRef = useRef<WebSocket | null>(null)
	const logsRef = useRef<HTMLDivElement | null>(null)

	const [logs, setLogs] = useState<string[]>([])

	const addLog = (msg: string) => {
		setLogs(prev => {
			const updated = [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]
			if (updated.length > 100) updated.shift() // máximo 100 logs
			return updated
		})
	}

	useEffect(() => {
		if (logsRef.current) {
			logsRef.current.scrollTop = logsRef.current.scrollHeight
		}
	}, [logs])

	// Cargar target desde /config
	useEffect(() => {
		fetch(`${API_URL}/config`)
			.then(res => res.json())
			.then((data: { target: number }) => setTarget(data.target))
			.catch(() => {})
	}, [])

	// Conexión WebSocket
	useEffect(() => {
		const connect = () => {
			const ws = new WebSocket(WS_URL)
			wsRef.current = ws

			ws.onclose = () => {
				setConnected(false)
				addLog('WebSocket desconectado, reintentando…')
				setTimeout(connect, 2000)
			}

			ws.onclose = () => {
				setConnected(false)
				setTimeout(connect, 2000)
			}

			ws.onmessage = event => {
				try {
					const data: WSData = JSON.parse(event.data)
					addLog('RX: ' + event.data)

					setTemp(data.temp)
					setHum(data.hum)
					setFan(data.fan)
					setTarget(data.target)
					setIsAuto(data.auto === 1)

					setHistory(prev => {
						const point: HistoryPoint = {
							t: Date.now(),
							temp: data.temp,
							hum: data.hum,
							fan: data.fan,
						}
						const merged = [...prev, point]
						if (merged.length > 60) merged.shift()
						return merged
					})
				} catch (err) {
					console.error('WS JSON parse error:', err)
				}
			}
		}

		connect()
	}, [])

	// -------------------------------------
	// Dispatcher WebSocket
	// -------------------------------------
	const sendWS = (obj: Record<string, unknown>) => {
		if (wsRef.current?.readyState === WebSocket.OPEN) {
			const json = JSON.stringify(obj)
			addLog('TX: ' + json)
			wsRef.current.send(json)
		}
	}

	const handleTargetChange = (v: number) => {
		setTarget(v)
		setIsAuto(true)
		sendWS({ setTarget: v })
	}

	const handleManualFanChange = (v: number) => {
		setManualFan(v)
		setIsAuto(false)
		sendWS({ setManualFan: v })
	}

	const handleSetAuto = () => {
		setIsAuto(true)
		sendWS({ setAuto: 1 })
	}

	return (
		<div className='app-root'>
			<div className='app-container'>
				<header className='header'>
					<h1>Mini Refrigeración</h1>
					<p>Dashboard ESP32 + AHT10 (Tiempo real)</p>
					<div className='connection'>
						● {connected ? 'Conectado' : 'Desconectado'}
					</div>
				</header>

				<div className='cards-grid'>
					{/* Temperatura */}
					<div className='card'>
						<h2>Temperatura</h2>
						<p className='value-display'>{temp?.toFixed(1) ?? '--'}°C</p>
						<p className='subtext'>Objetivo: {target.toFixed(1)} °C</p>

						<div className='slider-group'>
							<label>Modificar objetivo</label>
							<input
								type='range'
								min={15}
								max={35}
								step={0.5}
								value={target}
								onChange={e => handleTargetChange(Number(e.target.value))}
							/>
						</div>
					</div>

					{/* Humedad */}
					<div className='card'>
						<h2>Humedad</h2>
						<p className='value-display'>{hum?.toFixed(1) ?? '--'}%</p>
						<p className='subtext'>Lectura del AHT10</p>
					</div>

					{/* Ventilador */}
					<div className='card'>
						<h2>Ventilador</h2>

						<div
							className={`mode-chip ${isAuto ? 'mode-auto' : 'mode-manual'}`}
						>
							{isAuto ? 'Automático' : 'Manual'}
						</div>

						<p className='value-display'>{fan} / 255</p>

						<button className='btn btn-primary' onClick={handleSetAuto}>
							Modo automático
						</button>

						<div className='slider-group'>
							<label>Modo manual (PWM)</label>
							<input
								type='range'
								min={0}
								max={255}
								value={manualFan}
								onChange={e => handleManualFanChange(Number(e.target.value))}
							/>
						</div>
					</div>
				</div>

				{/* Gráfico de temperatura */}
				<div className='card chart-card'>
					<h2>Temperatura en tiempo real</h2>
					<TempChart data={history} />
				</div>

				{/* Gráfico del ventilador */}
				<div className='card chart-card'>
					<h2>Velocidad del ventilador (PWM)</h2>
					<FanChart data={history} />
				</div>

				<div className='card chart-card'>
					<h2>Logs</h2>
					<div className='logs-box' ref={logsRef}>
						{logs.map((l, i) => (
							<div key={i} className='log-line'>
								{l}
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	)
}

export default App
