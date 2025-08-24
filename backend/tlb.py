"""
Translation Lookaside Buffer (TLB) Implementation

This module implements a TLB with configurable replacement policies
for the RISC-V virtual memory simulation.
"""

from typing import Dict, List, Optional, Tuple
from collections import OrderedDict
import time

class TLBEntry:
    """Represents a single TLB entry"""
    
    def __init__(self, virtual_page: int, physical_page: int, permissions: Dict = None):
        self.virtual_page = virtual_page
        self.physical_page = physical_page
        self.permissions = permissions or {}
        self.access_time = time.time()
        self.access_count = 0
    
    def access(self):
        """Mark this entry as accessed"""
        self.access_time = time.time()
        self.access_count += 1
    
    def to_dict(self) -> Dict:
        """Convert TLB entry to dictionary for JSON serialization"""
        return {
            'virtual_page': self.virtual_page,
            'physical_page': self.physical_page,
            'permissions': self.permissions,
            'access_time': self.access_time,
            'access_count': self.access_count
        }

class TLB:
    """
    Translation Lookaside Buffer Implementation
    
    The TLB caches virtual-to-physical page translations to avoid
    expensive page table walks.
    """
    
    def __init__(self, size: int = 16, replacement_policy: str = 'LRU'):
        """
        Initialize TLB
        
        Args:
            size: Number of entries in the TLB
            replacement_policy: 'LRU' (Least Recently Used) or 'FIFO' (First In, First Out)
        """
        self.size = size
        self.replacement_policy = replacement_policy.upper()
        
        # TLB entries: virtual_page -> TLBEntry
        self.entries = {}
        
        # For LRU: OrderedDict to track access order
        # For FIFO: List to track insertion order
        if self.replacement_policy == 'LRU':
            self.access_order = OrderedDict()
        else:  # FIFO
            self.insertion_order = []
        
        # Statistics
        self.hits = 0
        self.misses = 0
        self.evictions = 0
    
    def lookup(self, virtual_page: int) -> Optional[Tuple[int, Dict]]:
        """
        Look up a virtual page in the TLB
        
        Args:
            virtual_page: Virtual page number to look up
            
        Returns:
            Tuple of (physical_page, permissions) if found, None otherwise
        """
        if virtual_page in self.entries:
            # TLB hit
            entry = self.entries[virtual_page]
            entry.access()
            self.hits += 1
            
            # Update access order for LRU
            if self.replacement_policy == 'LRU':
                # Move to end (most recently used)
                self.access_order.move_to_end(virtual_page)
            
            return entry.physical_page, entry.permissions
        else:
            # TLB miss
            self.misses += 1
            return None
    
    def insert(self, virtual_page: int, physical_page: int, permissions: Dict = None) -> Optional[TLBEntry]:
        """
        Insert a new translation into the TLB
        
        Args:
            virtual_page: Virtual page number
            physical_page: Physical page number
            permissions: Page permissions
            
        Returns:
            Evicted entry if TLB was full, None otherwise
        """
        # Check if TLB is full
        if len(self.entries) >= self.size:
            evicted_entry = self._evict_entry()
        else:
            evicted_entry = None
        
        # Create new entry
        entry = TLBEntry(virtual_page, physical_page, permissions)
        self.entries[virtual_page] = entry
        
        # Update tracking structures
        if self.replacement_policy == 'LRU':
            self.access_order[virtual_page] = entry
        else:  # FIFO
            self.insertion_order.append(virtual_page)
        
        return evicted_entry
    
    def _evict_entry(self) -> Optional[TLBEntry]:
        """
        Evict an entry based on the replacement policy
        
        Returns:
            The evicted TLB entry
        """
        if self.replacement_policy == 'LRU':
            # Remove least recently used entry (first in OrderedDict)
            if self.access_order:
                virtual_page = next(iter(self.access_order))
                entry = self.entries.pop(virtual_page)
                del self.access_order[virtual_page]
                self.evictions += 1
                return entry
        else:  # FIFO
            # Remove first inserted entry
            if self.insertion_order:
                virtual_page = self.insertion_order.pop(0)
                entry = self.entries.pop(virtual_page)
                self.evictions += 1
                return entry
        
        return None
    
    def invalidate(self, virtual_page: int) -> bool:
        """
        Invalidate a TLB entry
        
        Args:
            virtual_page: Virtual page number to invalidate
            
        Returns:
            True if entry was found and invalidated, False otherwise
        """
        if virtual_page in self.entries:
            entry = self.entries.pop(virtual_page)
            
            # Remove from tracking structures
            if self.replacement_policy == 'LRU':
                if virtual_page in self.access_order:
                    del self.access_order[virtual_page]
            else:  # FIFO
                if virtual_page in self.insertion_order:
                    self.insertion_order.remove(virtual_page)
            
            return True
        return False
    
    def invalidate_all(self):
        """Invalidate all TLB entries"""
        self.entries.clear()
        if self.replacement_policy == 'LRU':
            self.access_order.clear()
        else:  # FIFO
            self.insertion_order.clear()
    
    def get_hit_rate(self) -> float:
        """Calculate TLB hit rate"""
        total_accesses = self.hits + self.misses
        return self.hits / total_accesses if total_accesses > 0 else 0.0
    
    def get_miss_rate(self) -> float:
        """Calculate TLB miss rate"""
        total_accesses = self.hits + self.misses
        return self.misses / total_accesses if total_accesses > 0 else 0.0
    
    def get_statistics(self) -> Dict:
        """Get TLB statistics"""
        return {
            'size': self.size,
            'replacement_policy': self.replacement_policy,
            'current_entries': len(self.entries),
            'hits': self.hits,
            'misses': self.misses,
            'evictions': self.evictions,
            'hit_rate': self.get_hit_rate(),
            'miss_rate': self.get_miss_rate(),
            'total_accesses': self.hits + self.misses
        }
    
    def get_entries(self) -> List[Dict]:
        """Get all TLB entries as a list of dictionaries"""
        return [entry.to_dict() for entry in self.entries.values()]
    
    def reset(self):
        """Reset TLB statistics and clear all entries"""
        self.entries.clear()
        if self.replacement_policy == 'LRU':
            self.access_order.clear()
        else:  # FIFO
            self.insertion_order.clear()
        
        self.hits = 0
        self.misses = 0
        self.evictions = 0
    
    def to_dict(self) -> Dict:
        """Convert TLB state to dictionary for JSON serialization"""
        return {
            'size': self.size,
            'replacement_policy': self.replacement_policy,
            'entries': self.get_entries(),
            'statistics': self.get_statistics()
        }
