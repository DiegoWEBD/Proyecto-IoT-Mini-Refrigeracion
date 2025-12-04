import React from 'react'
import {
	XAxis,
	YAxis,
	Tooltip,
	CartesianGrid,
	ResponsiveContainer,
	Area,
	AreaChart,
} from 'recharts'
import type { HistoryPoint } from './types'

interface Props {
	data: HistoryPoint[]
}

const TempChart: React.FC<Props> = ({ data }) => {
	if (data.length < 2) return <p className='hint'>Esperando datos...</p>

	const formatted = data.map(d => ({
		time: new Date(d.t).toLocaleTimeString('es-CL', {
			minute: '2-digit',
			second: '2-digit',
		}),
		temp: d.temp,
	}))

	return (
		<div style={{ width: '100%', height: 260 }}>
			<ResponsiveContainer>
				<AreaChart data={formatted}>
					<defs>
						<linearGradient id='tempColor' x1='0' y1='0' x2='0' y2='1'>
							<stop offset='0%' stopColor='#38bdf8' stopOpacity={0.8} />
							<stop offset='100%' stopColor='#38bdf8' stopOpacity={0.1} />
						</linearGradient>
					</defs>

					<CartesianGrid strokeDasharray='3 3' opacity={0.15} />
					<XAxis dataKey='time' stroke='#ccc' />
					<YAxis stroke='#ccc' />
					<Tooltip
						wrapperStyle={{
							backgroundColor: '#1d2127',
							borderRadius: 8,
							border: '1px solid #333',
						}}
					/>

					<Area
						type='monotone'
						dataKey='temp'
						stroke='#38bdf8'
						fill='url(#tempColor)'
						strokeWidth={2}
					/>
				</AreaChart>
			</ResponsiveContainer>
		</div>
	)
}

export default TempChart
