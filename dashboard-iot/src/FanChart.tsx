import React from 'react'
import {
	LineChart,
	Line,
	XAxis,
	YAxis,
	Tooltip,
	CartesianGrid,
	ResponsiveContainer,
} from 'recharts'
import type { HistoryPoint } from './types'

interface Props {
	data: HistoryPoint[]
}

const FanChart: React.FC<Props> = ({ data }) => {
	if (data.length < 2) return <p className='hint'>Esperando datos...</p>

	const formatted = data.map(d => ({
		time: new Date(d.t).toLocaleTimeString('es-CL', {
			minute: '2-digit',
			second: '2-digit',
		}),
		fan: d.fan,
	}))

	return (
		<div style={{ width: '100%', height: 260 }}>
			<ResponsiveContainer>
				<LineChart data={formatted}>
					<CartesianGrid strokeDasharray='3 3' opacity={0.15} />
					<XAxis dataKey='time' stroke='#ccc' />
					<YAxis stroke='#ccc' domain={[0, 255]} />
					<Tooltip
						wrapperStyle={{
							backgroundColor: '#1d2127',
							borderRadius: 8,
							border: '1px solid #333',
						}}
					/>

					<Line
						type='monotone'
						dataKey='fan'
						stroke='#4ade80'
						strokeWidth={2}
						dot={false}
						animationDuration={500}
					/>
				</LineChart>
			</ResponsiveContainer>
		</div>
	)
}

export default FanChart
