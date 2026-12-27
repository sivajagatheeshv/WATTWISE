# WATTWISE
### Understand Every Unit. Investigate Every Spike.

WATTWISE is an intelligent electricity bill investigation platform designed to help users understand changes in electricity consumption and identify unusual usage patterns.

## Features

- Electricity bill entry
- CSV bill data import
- Historical consumption comparison
- Daily electricity usage normalization (kWh/day)
- Configurable anomaly detection
- Investigation guidance for unusual increases
- Interactive consumption charts
- Energy-saving scenario simulator

## How It Works

1. Enter electricity bill details or import a CSV file.
2. WATTWISE calculates average daily consumption.
3. Historical usage is compared against previous billing periods.
4. Unusual increases are flagged using a configurable threshold.
5. Investigation guidance suggests factors worth checking.

## Technology Stack

- React
- Vite
- JavaScript
- Recharts
- PapaParse
- Lucide React
- CSS

## Important Note

WATTWISE provides rule-based anomaly detection and investigation guidance. It does not directly identify faulty appliances or connect to live electricity meters.

## Run Locally

```bash
npm install
npm run dev
