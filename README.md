# Virtual Memory Simulation and Animation using RISC-V

An interactive simulation tool that visually explains how virtual memory works in a RISC-V processor. This project helps students and learners understand low-level memory management concepts through real-time animations and simulations.

## Features

- **Interactive Virtual Memory Simulation**: Simulate RISC-V virtual memory operations
- **Real-time Animations**: Visual representation of address translation, page table walks, and TLB operations
- **Sv32 Page Table Support**: Implements the RISC-V Sv32 two-level page table format
- **TLB Simulation**: Translation Lookaside Buffer with configurable replacement policies (LRU/FIFO)
- **Page Fault Handling**: Visual demonstration of page fault scenarios
- **Performance Statistics**: TLB hit rates, page fault counts, and memory access patterns
- **Instruction Trace Support**: Process RISC-V instruction traces for realistic simulation

## Architecture

### Frontend (JavaScript/HTML/CSS)
- Interactive web interface for user input and configuration
- Real-time animations using Canvas/SVG
- Statistics dashboard and performance metrics
- Responsive design for various screen sizes

### Backend (Python)
- RISC-V virtual memory simulation engine
- Sv32 page table implementation
- TLB with configurable replacement policies
- JSON API for frontend communication

## Quick Start

1. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Application**:
   ```bash
   python app.py
   ```

3. **Open Browser**:
   Navigate to `http://localhost:5000`

## Usage

1. **Input Virtual Address**: Enter a virtual address in hexadecimal format
2. **Configure Simulation**: Select TLB size, replacement policy, and other options
3. **Run Simulation**: Watch the step-by-step animation of memory operations
4. **Analyze Results**: View performance statistics and memory access patterns

## Project Structure

```
ACAD/
├── app.py                 # Main Flask application
├── backend/
│   ├── __init__.py
│   ├── memory_simulator.py    # Core memory simulation engine
│   ├── page_table.py          # Sv32 page table implementation
│   ├── tlb.py                 # TLB implementation
│   └── instruction_parser.py  # RISC-V instruction parsing
├── static/
│   ├── css/
│   │   └── style.css          # Main stylesheet
│   ├── js/
│   │   ├── main.js            # Main frontend logic
│   │   ├── animation.js       # Animation engine
│   │   └── simulator.js       # Frontend simulation logic
│   └── images/                # UI assets
├── templates/
│   └── index.html             # Main HTML template
├── requirements.txt           # Python dependencies
└── README.md                 # This file
```

## Educational Value

This simulation helps students understand:
- Virtual to physical address translation
- Page table structure and traversal
- TLB operation and cache behavior
- Page fault handling and memory management
- Performance implications of different memory access patterns

## Contributing

Feel free to contribute improvements, bug fixes, or additional features to make this educational tool even better!

## License

This project is open source and available under the MIT License.
