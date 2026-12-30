'use client';

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Text,
  Tooltip,
} from 'recharts';

const TICK_SIZE = 8;
const EDGE_PADDING = 8;
// Room for the longest single word beside the chart ("Kreatywność", "Kompetencje")
const SIDE_LABEL_WIDTH = 72;
const LABEL_HEIGHT = 17;
// Recharts measures text with this style, so the size needs its unit
const LABEL_STYLE = { fontSize: '11px', fontFamily: "var(--font-poppins), 'Poppins', sans-serif" };

export interface AttributesRadarItem {
  attribute: string;
  score: number;
}

export interface AttributesRadarProps {
  data: AttributesRadarItem[];
  // Tooltip label of the score
  name: string;
  maxScore: number;
  formatScore: (score: number) => string;
  colors: { grid: string; label: string; score: string; tooltipBorder: string };
}

type AttributeLabelProps = {
  x: number;
  y: number;
  textAnchor: 'start' | 'middle' | 'end';
  // coordinate = angle in degrees, 90 is the top of the chart
  payload: { value: string; coordinate: number };
  fill: string;
  chartWidth: number;
  outerRadius: number;
};

/** Axis label that wraps to the space left between the chart and its container's edge. */
function AttributeLabel({
  x,
  y,
  textAnchor,
  payload,
  fill,
  chartWidth,
  outerRadius,
}: AttributeLabelProps) {
  const angle = (payload.coordinate * Math.PI) / 180;
  const distanceFromCenter = Math.abs(Math.cos(angle)) * (outerRadius + TICK_SIZE);
  const availableWidth =
    textAnchor === 'middle'
      ? // Stays between the two neighbouring labels, 45° to each side with 8 attributes
        Math.SQRT2 * (outerRadius + TICK_SIZE) - EDGE_PADDING
      : chartWidth / 2 - distanceFromCenter - EDGE_PADDING;
  // Extra lines grow away from the chart, never over it
  const height = Math.sin(angle);
  const verticalAnchor = height > 0.1 ? 'end' : height < -0.1 ? 'start' : 'middle';
  // On a very small chart the top and bottom labels would touch their neighbours
  const clearance =
    textAnchor === 'middle'
      ? Math.max(0, LABEL_HEIGHT - (1 - Math.SQRT1_2) * (outerRadius + TICK_SIZE))
      : 0;

  return (
    <Text
      x={x}
      y={y - Math.sign(height) * clearance}
      width={availableWidth}
      textAnchor={textAnchor}
      verticalAnchor={verticalAnchor}
      fill={fill}
      style={LABEL_STYLE}
    >
      {payload.value}
    </Text>
  );
}

/** Gets its size from ResponsiveContainer and shrinks so the side labels always fit. */
function SizedRadar({
  data,
  name,
  maxScore,
  formatScore,
  colors,
  width = 0,
  height = 0,
}: AttributesRadarProps & { width?: number; height?: number }) {
  const outerRadius = Math.max(
    0,
    Math.min(height * 0.4, width / 2 - SIDE_LABEL_WIDTH - TICK_SIZE - EDGE_PADDING)
  );

  return (
    <RadarChart
      width={width}
      height={height}
      cx="50%"
      cy="50%"
      outerRadius={outerRadius}
      data={data}
    >
      <PolarGrid stroke={colors.grid} />
      <PolarAngleAxis
        dataKey="attribute"
        tick={(props) => (
          <AttributeLabel
            {...props}
            fill={colors.label}
            chartWidth={width}
            outerRadius={outerRadius}
          />
        )}
      />
      <PolarRadiusAxis tick={false} angle={30} domain={[0, maxScore]} opacity={0} />
      <Radar
        name={name}
        dataKey="score"
        stroke={colors.score}
        fill={colors.score}
        fillOpacity={0.35}
      />
      <Tooltip
        contentStyle={{
          background: '#191A23',
          border: `1px solid ${colors.tooltipBorder}`,
          borderRadius: 12,
        }}
        formatter={formatScore}
      />
    </RadarChart>
  );
}

/** Radar of eight attributes whose labels stay readable down to a 320 px screen. */
export function AttributesRadar({ height, ...props }: AttributesRadarProps & { height: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <SizedRadar {...props} />
    </ResponsiveContainer>
  );
}
