"""
RISC-V Instruction Parser

This module parses RISC-V instructions and extracts memory addresses
for virtual memory simulation.
"""

import re
from typing import List, Optional, Tuple, Dict

class InstructionParser:
    """
    Parser for RISC-V instructions to extract memory addresses
    
    Supports common RISC-V load/store instructions and can extract
    virtual addresses for memory simulation.
    """
    
    def __init__(self):
        # Regular expressions for different instruction formats
        self.load_store_pattern = re.compile(
            r'^\s*([a-z]+)\s+([a-z0-9]+),\s*([0-9]+)\(([a-z0-9]+)\)\s*$'
        )
        
        # Load/store instructions that access memory
        self.memory_instructions = {
            'lb', 'lh', 'lw', 'lbu', 'lhu', 'lwu', 'ld',  # Load instructions
            'sb', 'sh', 'sw', 'sd'  # Store instructions
        }
        
        # Register names for address calculation
        self.registers = {
            'zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1',
            'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7',
            's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11',
            't3', 't4', 't5', 't6', 'x0', 'x1', 'x2', 'x3', 'x4', 'x5',
            'x6', 'x7', 'x8', 'x9', 'x10', 'x11', 'x12', 'x13', 'x14', 'x15',
            'x16', 'x17', 'x18', 'x19', 'x20', 'x21', 'x22', 'x23', 'x24', 'x25',
            'x26', 'x27', 'x28', 'x29', 'x30', 'x31'
        }
    
    def parse_instruction(self, instruction: str) -> Optional[Dict]:
        """
        Parse a single RISC-V instruction
        
        Args:
            instruction: Instruction string (e.g., "lw t0, 100(sp)")
            
        Returns:
            Dictionary with parsed instruction information or None if invalid
        """
        instruction = instruction.strip()
        
        # Try to match load/store pattern
        match = self.load_store_pattern.match(instruction)
        if match:
            opcode, rd, offset, rs1 = match.groups()
            
            if opcode in self.memory_instructions:
                return {
                    'type': 'memory',
                    'opcode': opcode,
                    'rd': rd,
                    'offset': int(offset),
                    'rs1': rs1,
                    'instruction': instruction
                }
        
        # Handle other instruction types (for future expansion)
        return {
            'type': 'other',
            'instruction': instruction
        }
    
    def extract_addresses(self, instruction: str) -> List[int]:
        """
        Extract memory addresses from an instruction
        
        Args:
            instruction: RISC-V instruction string
            
        Returns:
            List of virtual addresses accessed by the instruction
        """
        parsed = self.parse_instruction(instruction)
        if not parsed or parsed['type'] != 'memory':
            return []
        
        # For now, we'll simulate with some example addresses
        # In a real implementation, you would need register values
        # and proper address calculation
        
        opcode = parsed['opcode']
        offset = parsed['offset']
        
        # Simulate different address patterns based on instruction type
        if opcode.startswith('l'):  # Load instruction
            # Simulate loading from different memory regions
            base_addresses = [0x1000, 0x2000, 0x3000, 0x4000]
            addresses = []
            for base in base_addresses:
                addresses.append(base + offset)
            return addresses
        elif opcode.startswith('s'):  # Store instruction
            # Simulate storing to different memory regions
            base_addresses = [0x5000, 0x6000, 0x7000, 0x8000]
            addresses = []
            for base in base_addresses:
                addresses.append(base + offset)
            return addresses
        
        return []
    
    def parse_trace_file(self, filename: str) -> List[str]:
        """
        Parse a trace file containing RISC-V instructions
        
        Args:
            filename: Path to the trace file
            
        Returns:
            List of instruction strings
        """
        instructions = []
        try:
            with open(filename, 'r') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#'):
                        instructions.append(line)
        except FileNotFoundError:
            print(f"Warning: Trace file {filename} not found")
        
        return instructions
    
    def generate_sample_trace(self, num_instructions: int = 10) -> List[str]:
        """
        Generate a sample instruction trace for testing
        
        Args:
            num_instructions: Number of instructions to generate
            
        Returns:
            List of sample RISC-V instructions
        """
        import random
        
        sample_instructions = [
            "lw t0, 0(sp)",
            "sw t1, 4(sp)",
            "lw t2, 8(sp)",
            "sw t3, 12(sp)",
            "lw t4, 16(sp)",
            "sw t5, 20(sp)",
            "lw t6, 24(sp)",
            "sw s0, 28(sp)",
            "lw s1, 32(sp)",
            "sw s2, 36(sp)",
            "lw s3, 40(sp)",
            "sw s4, 44(sp)",
            "lw s5, 48(sp)",
            "sw s6, 52(sp)",
            "lw s7, 56(sp)"
        ]
        
        return random.sample(sample_instructions, min(num_instructions, len(sample_instructions)))
    
    def calculate_address(self, base_register: str, offset: int, register_values: Dict[str, int] = None) -> Optional[int]:
        """
        Calculate the actual virtual address from register values
        
        Args:
            base_register: Register name (e.g., 'sp', 't0')
            offset: Immediate offset
            register_values: Dictionary mapping register names to values
            
        Returns:
            Calculated virtual address or None if register value unknown
        """
        if register_values and base_register in register_values:
            return register_values[base_register] + offset
        
        # Return None if we don't have register values
        return None
    
    def get_instruction_info(self, instruction: str) -> Dict:
        """
        Get detailed information about an instruction
        
        Args:
            instruction: RISC-V instruction string
            
        Returns:
            Dictionary with instruction details
        """
        parsed = self.parse_instruction(instruction)
        if not parsed:
            return {'error': 'Invalid instruction'}
        
        info = {
            'instruction': instruction,
            'parsed': parsed,
            'addresses': self.extract_addresses(instruction)
        }
        
        if parsed['type'] == 'memory':
            info['memory_access'] = True
            info['access_type'] = 'load' if parsed['opcode'].startswith('l') else 'store'
            info['data_size'] = self._get_data_size(parsed['opcode'])
        else:
            info['memory_access'] = False
        
        return info
    
    def _get_data_size(self, opcode: str) -> int:
        """Get data size in bytes for a memory instruction"""
        size_map = {
            'lb': 1, 'lbu': 1, 'sb': 1,  # Byte
            'lh': 2, 'lhu': 2, 'sh': 2,  # Halfword
            'lw': 4, 'lwu': 4, 'sw': 4,  # Word
            'ld': 8, 'sd': 8  # Doubleword
        }
        return size_map.get(opcode, 4)
