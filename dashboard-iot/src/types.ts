export interface WSData {
	temp: number
	hum: number
	fan: number
	target: number
	auto: 0 | 1
}

export interface HistoryPoint {
	t: number
	temp: number
	hum: number
	fan: number
}
