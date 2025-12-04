import { useEffect, useState } from 'react'

export default function useAHT10() {
	const [data, setData] = useState({ temperatura: 0, humedad: 0 })

	useEffect(() => {
		const ws = new WebSocket('ws://192.168.1.29:81')

		ws.onmessage = event => {
			const json = JSON.parse(event.data)
			setData(json)
		}

		ws.onerror = err => console.error('WS error:', err)

		return () => ws.close()
	}, [])

	return data
}
