"""
RISC-V Virtual Memory Simulator

This module provides the main simulation engine that coordinates
page table operations, TLB management, and address translation.
"""

from typing import Dict, List, Optional, Tuple
from .page_table import Sv32PageTable, PageTableEntry
from .tlb import TLB
from .instruction_parser import InstructionParser

class MemorySimulator:
    """
    Main Virtual Memory Simulator for RISC-V
    
    This class coordinates the page table, TLB, and instruction parsing
    to provide a complete virtual memory simulation.
    """
    
    def __init__(self, tlb_size: int = 16, replacement_policy: str = 'LRU',
                 enable_tlb: bool = True, enable_page_faults: bool = True):
        """
        Initialize the memory simulator
        
        Args:
            tlb_size: Number of entries in the TLB
            replacement_policy: TLB replacement policy ('LRU' or 'FIFO')
            enable_tlb: Whether to use TLB for address translation
            enable_page_faults: Whether to handle page faults automatically
        """
        self.tlb_size = tlb_size
        self.replacement_policy = replacement_policy
        self.enable_tlb = enable_tlb
        self.enable_page_faults = enable_page_faults
        
        # Initialize components
        self.page_table = Sv32PageTable()
        self.tlb = TLB(size=tlb_size, replacement_policy=replacement_policy)
        self.instruction_parser = InstructionParser()
        
        # Simulation state
        self.total_accesses = 0
        self.tlb_hits = 0
        self.tlb_misses = 0
        self.page_faults = 0
        self.successful_translations = 0
        
        # Performance tracking
        self.access_history = []
    
    def simulate_address(self, virtual_address: int) -> Dict:
        """
        Simulate virtual memory access for a single address
        
        Args:
            virtual_address: Virtual address to translate
            
        Returns:
            Dictionary with simulation results
        """
        self.total_accesses += 1
        
        # Extract virtual page number
        virtual_page = virtual_address >> 12
        
        result = {
            'virtual_address': virtual_address,
            'virtual_page': virtual_page,
            'tlb_hit': False,
            'page_fault': False,
            'translation_successful': False,
            'physical_address': None,
            'tlb_eviction': None,
            'page_table_walk': [],
            'performance_metrics': {}
        }
        
        # Step 1: TLB Lookup
        if self.enable_tlb:
            tlb_result = self.tlb.lookup(virtual_page)
            if tlb_result:
                # TLB hit
                physical_page, permissions = tlb_result
                physical_address = (physical_page << 12) | (virtual_address & 0xFFF)
                
                result['tlb_hit'] = True
                result['translation_successful'] = True
                result['physical_address'] = physical_address
                result['permissions'] = permissions
                
                self.tlb_hits += 1
                self.successful_translations += 1
                
            else:
                # TLB miss - need page table walk
                result['tlb_hit'] = False
                self.tlb_misses += 1
                
                # Step 2: Page Table Walk
                translation_success, physical_address, walk_trace = self.page_table.translate_address(virtual_address)
                result['page_table_walk'] = walk_trace
                
                if translation_success:
                    # Translation successful
                    result['translation_successful'] = True
                    result['physical_address'] = physical_address
                    self.successful_translations += 1
                    
                    # Update TLB with new translation
                    physical_page = physical_address >> 12
                    permissions = self._get_page_permissions(virtual_page)
                    evicted_entry = self.tlb.insert(virtual_page, physical_page, permissions)
                    
                    if evicted_entry:
                        result['tlb_eviction'] = {
                            'virtual_page': evicted_entry.virtual_page,
                            'physical_page': evicted_entry.physical_page
                        }
                    
                else:
                    # Page fault
                    result['page_fault'] = True
                    self.page_faults += 1
                    
                    if self.enable_page_faults:
                        # Handle page fault
                        self.page_table.handle_page_fault(virtual_address)
                        
                        # Retry translation
                        translation_success, physical_address, _ = self.page_table.translate_address(virtual_address)
                        if translation_success:
                            result['translation_successful'] = True
                            result['physical_address'] = physical_address
                            self.successful_translations += 1
                            
                            # Update TLB
                            physical_page = physical_address >> 12
                            permissions = self._get_page_permissions(virtual_page)
                            evicted_entry = self.tlb.insert(virtual_page, physical_page, permissions)
                            
                            if evicted_entry:
                                result['tlb_eviction'] = {
                                    'virtual_page': evicted_entry.virtual_page,
                                    'physical_page': evicted_entry.physical_page
                                }
        else:
            # TLB disabled - direct page table walk
            translation_success, physical_address, walk_trace = self.page_table.translate_address(virtual_address)
            result['page_table_walk'] = walk_trace
            
            if translation_success:
                result['translation_successful'] = True
                result['physical_address'] = physical_address
                self.successful_translations += 1
            else:
                result['page_fault'] = True
                self.page_faults += 1
                
                if self.enable_page_faults:
                    # Handle page fault
                    self.page_table.handle_page_fault(virtual_address)
                    
                    # Retry translation
                    translation_success, physical_address, _ = self.page_table.translate_address(virtual_address)
                    if translation_success:
                        result['translation_successful'] = True
                        result['physical_address'] = physical_address
                        self.successful_translations += 1
        
        # Calculate performance metrics
        result['performance_metrics'] = self._calculate_performance_metrics()
        
        # Add TLB and page table state
        result['tlb_state'] = self.get_tlb_state()
        result['page_table_state'] = self.get_page_table_state()
        
        # Store in access history
        self.access_history.append(result)
        
        return result
    
    def simulate_instruction_trace(self, instructions: List[str]) -> Dict:
        """
        Simulate a sequence of RISC-V instructions
        
        Args:
            instructions: List of RISC-V instruction strings
            
        Returns:
            Dictionary with overall simulation results
        """
        results = []
        
        for instruction in instructions:
            # Extract addresses from instruction
            addresses = self.instruction_parser.extract_addresses(instruction)
            
            instruction_result = {
                'instruction': instruction,
                'addresses': addresses,
                'translations': []
            }
            
            # Simulate each address
            for address in addresses:
                translation_result = self.simulate_address(address)
                instruction_result['translations'].append(translation_result)
            
            results.append(instruction_result)
        
        # Calculate overall statistics
        overall_stats = self._calculate_overall_statistics(results)
        
        return {
            'instructions': results,
            'overall_statistics': overall_stats,
            'performance_metrics': self._calculate_performance_metrics(),
            'tlb_state': self.get_tlb_state(),
            'page_table_state': self.get_page_table_state()
        }
    
    def _get_page_permissions(self, virtual_page: int) -> Dict:
        """
        Get permissions for a virtual page
        
        Args:
            virtual_page: Virtual page number
            
        Returns:
            Dictionary with page permissions
        """
        # For simplicity, we'll use default permissions
        # In a real system, this would come from the page table entry
        return {
            'readable': True,
            'writable': True,
            'executable': False,
            'user_accessible': False
        }
    
    def _calculate_performance_metrics(self) -> Dict:
        """Calculate current performance metrics"""
        return {
            'total_accesses': self.total_accesses,
            'tlb_hits': self.tlb_hits,
            'tlb_misses': self.tlb_misses,
            'tlb_hit_rate': self.tlb_hits / self.total_accesses if self.total_accesses > 0 else 0.0,
            'tlb_miss_rate': self.tlb_misses / self.total_accesses if self.total_accesses > 0 else 0.0,
            'page_faults': self.page_faults,
            'page_fault_rate': self.page_faults / self.total_accesses if self.total_accesses > 0 else 0.0,
            'successful_translations': self.successful_translations,
            'translation_success_rate': self.successful_translations / self.total_accesses if self.total_accesses > 0 else 0.0
        }
    
    def _calculate_overall_statistics(self, results: List[Dict]) -> Dict:
        """Calculate overall statistics from instruction trace results"""
        total_instructions = len(results)
        total_addresses = sum(len(result['addresses']) for result in results)
        total_translations = sum(len(result['translations']) for result in results)
        
        # Count TLB hits/misses and page faults
        tlb_hits = 0
        tlb_misses = 0
        page_faults = 0
        
        for result in results:
            for translation in result['translations']:
                if translation['tlb_hit']:
                    tlb_hits += 1
                else:
                    tlb_misses += 1
                
                if translation['page_fault']:
                    page_faults += 1
        
        return {
            'total_instructions': total_instructions,
            'total_addresses': total_addresses,
            'total_translations': total_translations,
            'tlb_hits': tlb_hits,
            'tlb_misses': tlb_misses,
            'tlb_hit_rate': tlb_hits / total_translations if total_translations > 0 else 0.0,
            'page_faults': page_faults,
            'page_fault_rate': page_faults / total_translations if total_translations > 0 else 0.0
        }
    
    def get_tlb_state(self) -> Dict:
        """Get current TLB state"""
        return self.tlb.to_dict()
    
    def get_page_table_state(self) -> Dict:
        """Get current page table state"""
        return {
            'statistics': self.page_table.get_statistics(),
            'page_directory_entries': len(self.page_table.page_directory),
            'page_table_entries': sum(len(pt) for pt in self.page_table.page_tables.values())
        }
    
    def reset(self):
        """Reset the simulator state"""
        self.page_table.reset()
        self.tlb.reset()
        self.total_accesses = 0
        self.tlb_hits = 0
        self.tlb_misses = 0
        self.page_faults = 0
        self.successful_translations = 0
        self.access_history = []
    
    def get_simulation_state(self) -> Dict:
        """Get complete simulation state"""
        return {
            'configuration': {
                'tlb_size': self.tlb_size,
                'replacement_policy': self.replacement_policy,
                'enable_tlb': self.enable_tlb,
                'enable_page_faults': self.enable_page_faults
            },
            'performance_metrics': self._calculate_performance_metrics(),
            'tlb_state': self.get_tlb_state(),
            'page_table_state': self.get_page_table_state(),
            'access_history': self.access_history[-10:]  # Last 10 accesses
        }
