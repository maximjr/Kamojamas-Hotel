import { OptimizedImage } from "../../components/OptimizedImage";
import React, { useState, useMemo } from "react";
import { 
  Search, Plus, Copy, Edit2, Archive, EyeOff, Eye, Trash2, ShieldAlert, Image as ImageIcon,
  CheckCircle, AlertCircle, X, Check, ChevronLeft, ChevronRight
} from "lucide-react";
import { formatRoomPrice, useRooms } from "../../hooks/useRooms";
import { roomService } from "../../services/roomService";
import { useAuth } from "../../contexts/AuthContext";
import { RoomData } from "../../types";
import { motion, AnimatePresence } from "motion/react";

export function RoomsTab({ rooms, reservations = [] }: { rooms: RoomData[], reservations?: any[] }) {
  const { userData } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [sortBy, setSortBy] = useState<"name" | "price" | "status">("name");
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomData | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<RoomData | null>(null);
  
  const isSuperAdmin = userData?.role === "SUPER_ADMIN";
  const canManageRooms = isSuperAdmin || userData?.role === "ADMIN";

  // Derive filter options
  const types = ["All", ...Array.from(new Set(rooms.map(r => r.roomType).filter(Boolean)))];
  const statuses = ["All", "AVAILABLE", "MAINTENANCE", "OCCUPIED", "OUT_OF_ORDER"];

  const filteredAndSortedRooms = useMemo(() => {
    let result = rooms.filter(room => {
       const matchSearch = room.roomName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           room.roomNumber?.toLowerCase().includes(searchTerm.toLowerCase());
       const matchType = typeFilter === "All" || room.roomType === typeFilter;
       const matchStatus = statusFilter === "All" || room.status === statusFilter;
       return matchSearch && matchType && matchStatus;
    });

    result.sort((a, b) => {
      if (sortBy === "name") return (a.roomName || "").localeCompare(b.roomName || "");
      if (sortBy === "price") return a.pricePerNight - b.pricePerNight;
      if (sortBy === "status") return (a.status || "").localeCompare(b.status || "");
      return 0;
    });

    return result;
  }, [rooms, searchTerm, typeFilter, statusFilter, sortBy]);

  // Pagination logic
  const totalPages = Math.ceil(filteredAndSortedRooms.length / itemsPerPage);
  const paginatedRooms = filteredAndSortedRooms.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Reset to page 1 if filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, statusFilter, sortBy]);

  const handleDuplicate = async (room: RoomData) => {
    if (!room.id) return;
    try {
      await roomService.duplicateRoom(room.id, userData?.uid);
    } catch (err) {
      console.error("Duplicate failed", err);
    }
  };

  const togglePublish = async (room: RoomData) => {
    if (!room.id) return;
    try {
      if (room.isPublished) await roomService.unpublishRoom(room.id, userData?.uid);
      else await roomService.publishRoom(room.id, userData?.uid);
    } catch (err) {
      console.error("Toggle publish failed", err);
    }
  };

  const handleArchive = async (room: RoomData) => {
    if (!room.id) return;
    try {
      await roomService.archiveRoom(room.id, userData?.uid);
    } catch (err) {
      console.error("Archive failed", err);
    }
  };

  const confirmDelete = async () => {
    if (!roomToDelete?.id) return;
    try {
      if (isSuperAdmin) {
        await roomService.permanentDeleteRoom(roomToDelete.id);
      } else {
        await roomService.softDeleteRoom(roomToDelete.id, userData?.uid);
      }
      setIsDeleteModalOpen(false);
      setRoomToDelete(null);
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Room Management</h2>
          <p className="text-sm text-gray-500">Manage your hotel's inventory, pricing, and availability</p>
        </div>
        
        {canManageRooms && (
          <button 
            onClick={() => { setEditingRoom(null); setIsFormOpen(true); }}
            className="bg-slate-900 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 hover:bg-slate-800 transition shadow-sm text-sm font-medium"
          >
            <Plus size={16} /> Add New Room
          </button>
        )}
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search by room name or number..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-gray-200 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-sm"
          />
        </div>
        
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <select 
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
          >
            {types.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
          >
            {statuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="name">Sort by Name</option>
            <option value="price">Sort by Price</option>
            <option value="status">Sort by Status</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 uppercase tracking-wider text-[10px] font-bold">
              <tr>
                <th className="px-6 py-4">Room Details</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Visibility</th>
                <th className="px-6 py-4">Price</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedRooms.map((room) => (
                <tr key={room.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                        {room.thumbnail ? (
                          <OptimizedImage src={room.thumbnail} alt={room.roomName} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <ImageIcon size={20} />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 flex items-center gap-2">
                          {room.roomName} 
                          <span className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-mono border border-gray-200">#{room.roomNumber}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {room.roomType} • {room.capacity} Guests
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      room.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20' :
                      room.status === 'OCCUPIED' ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20' :
                      room.status === 'MAINTENANCE' ? 'bg-orange-50 text-orange-700 ring-1 ring-orange-600/20' :
                      'bg-red-50 text-red-700 ring-1 ring-red-600/20'
                    }`}>
                      {room.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {room.isPublished ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-medium">
                        <CheckCircle size={14} /> Published
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-gray-500 text-xs font-medium">
                        <EyeOff size={14} /> Draft
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-bold text-gray-900">
                    {formatRoomPrice(room.pricePerNight)}
                  </td>
                  <td className="px-6 py-4">
                    {canManageRooms && (
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => togglePublish(room)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded" title={room.isPublished ? "Unpublish" : "Publish"}>
                          {room.isPublished ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                        <button onClick={() => handleDuplicate(room)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-gray-100 rounded" title="Duplicate">
                          <Copy size={16} />
                        </button>
                        <button onClick={() => { setEditingRoom(room); setIsFormOpen(true); }} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded" title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => { setRoomToDelete(room); setIsDeleteModalOpen(true); }} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded" title={isSuperAdmin ? "Permanent Delete" : "Archive"}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {paginatedRooms.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    <ImageIcon className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                    <p className="font-medium text-gray-900">No rooms found</p>
                    <p className="text-xs mt-1">Adjust your filters or add a new room.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50">
            <span className="text-xs text-gray-500 font-medium">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredAndSortedRooms.length)} of {filteredAndSortedRooms.length} rooms
            </span>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded-md hover:bg-gray-200 text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-xs font-bold text-gray-700">
                Page {currentPage} of {totalPages}
              </span>
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1 rounded-md hover:bg-gray-200 text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
         {isDeleteModalOpen && roomToDelete && (
            <motion.div 
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
               <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 10 }} 
                  animate={{ opacity: 1, scale: 1, y: 0 }} 
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden"
               >
                   <div className="p-6">
                       <div className="flex items-center gap-4 mb-4">
                           <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                               <ShieldAlert className="text-red-500" size={24} />
                           </div>
                           <div>
                               <h3 className="text-lg font-bold text-gray-900">
                                 {isSuperAdmin ? "Permanent Delete Room" : "Archive Room"}
                               </h3>
                               <p className="text-sm text-gray-500 mt-1">
                                 {isSuperAdmin 
                                   ? `This will permanently delete ${roomToDelete.roomName} and remove all history.` 
                                   : `This will hide ${roomToDelete.roomName} from inventory. Past reservations are kept.`}
                               </p>
                           </div>
                       </div>
                   </div>
                   <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
                       <button onClick={() => setIsDeleteModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-sm">
                           Cancel
                       </button>
                       <button onClick={confirmDelete} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors shadow-sm">
                           {isSuperAdmin ? "Delete Permanently" : "Archive Room"}
                       </button>
                   </div>
               </motion.div>
            </motion.div>
         )}
      </AnimatePresence>

      <AnimatePresence>
         {isFormOpen && (
            <RoomEditorModal 
               isOpen={isFormOpen} 
               onClose={() => setIsFormOpen(false)} 
               room={editingRoom}
               userId={userData?.uid}
               rooms={rooms}
            />
         )}
      </AnimatePresence>
    </div>
  );
}

function RoomEditorModal({ isOpen, onClose, room, userId, rooms }: { isOpen: boolean, onClose: () => void, room: RoomData | null, userId?: string, rooms: RoomData[] }) {
  const [formData, setFormData] = useState<Partial<RoomData>>(
    room || {
      roomName: "",
      roomNumber: "",
      roomType: "Standard",
      description: "",
      pricePerNight: 0,
      currency: "USD",
      capacity: 2,
      beds: 1,
      bathrooms: 1,
      amenities: [],
      images: [],
      thumbnail: "",
      status: "AVAILABLE",
      isPublished: true,
      featured: false
    }
  );
  
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value
    }));
  };

  const handleAmenitiesChange = (e: any) => {
    const val = e.target.value;
    setFormData(prev => ({ ...prev, amenities: val.split(",").map((s: string) => s.trim()).filter(Boolean) }));
  };

  const handleImagesChange = (e: any) => {
    const val = e.target.value;
    const urls = val.split(",").map((s: string) => s.trim()).filter(Boolean);
    setFormData(prev => ({ 
      ...prev, 
      images: urls,
      thumbnail: urls[0] || prev.thumbnail 
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    
    // Validation
    if (!formData.roomName || !formData.roomNumber || !formData.pricePerNight) {
      setError("Name, Number, and Price are required.");
      setSaving(false);
      return;
    }

    // Check for room number uniqueness
    const isDuplicateNumber = rooms.some(r => r.roomNumber === formData.roomNumber && r.id !== room?.id);
    if (isDuplicateNumber) {
      setError(`Room number ${formData.roomNumber} is already in use.`);
      setSaving(false);
      return;
    }

    try {
      if (room?.id) {
        await roomService.updateRoom(room.id, formData, userId);
      } else {
        await roomService.createRoom(formData as any, userId);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to save room.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
        className="bg-white rounded-2xl shadow-xl max-w-3xl w-full my-8 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{room ? "Edit Room" : "Add New Room"}</h3>
            <p className="text-xs text-gray-500 mt-1">Configure details, pricing, and availability.</p>
          </div>
          <button onClick={onClose} aria-label="Close modal" className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-slate-900">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-100 text-red-600 rounded-lg text-sm font-medium flex items-center gap-2">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          
          <form id="room-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b pb-2">Basic Info</h4>
                
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Room Name <span className="text-red-500">*</span></label>
                  <input required name="roomName" value={formData.roomName} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g. Presidential Suite" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Room Number <span className="text-red-500">*</span></label>
                    <input required name="roomNumber" value={formData.roomNumber} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g. 101" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Type</label>
                    <input name="roomType" value={formData.roomType} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g. Standard" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Description</label>
                  <textarea name="description" value={formData.description} onChange={handleChange} rows={3} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" placeholder="Room description..." />
                </div>
              </div>
              
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b pb-2">Pricing & Capacity</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Price / Night <span className="text-red-500">*</span></label>
                    <input type="number" required min="0" name="pricePerNight" value={formData.pricePerNight} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Currency</label>
                    <select name="currency" value={formData.currency} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500">
                      <option value="USD">USD ($)</option>
                      <option value="NGN">NGN (₦)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Capacity</label>
                    <input type="number" min="1" name="capacity" value={formData.capacity} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Beds</label>
                    <input type="number" min="1" name="beds" value={formData.beds} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Baths</label>
                    <input type="number" min="1" name="bathrooms" value={formData.bathrooms} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b pb-2">Media & Features</h4>
              
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Image URLs (comma separated)</label>
                <input 
                  type="text" 
                  value={formData.images?.join(", ")} 
                  onChange={handleImagesChange} 
                  className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" 
                  placeholder="https://example.com/img1.jpg, https://example.com/img2.jpg" 
                />
                {formData.thumbnail && (
                  <div className="mt-3 w-32 h-20 rounded-lg overflow-hidden border border-gray-200">
                    <OptimizedImage src={formData.thumbnail} className="w-full h-full object-cover" alt="Preview" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Amenities (comma separated)</label>
                <input 
                  type="text" 
                  value={formData.amenities?.join(", ")} 
                  onChange={handleAmenitiesChange} 
                  className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500" 
                  placeholder="WiFi, Balcony, King Bed..." 
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider border-b pb-2">State & Visibility</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                   <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Status</label>
                   <select name="status" value={formData.status} onChange={handleChange} className="w-full border-gray-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500">
                      <option value="AVAILABLE">Available</option>
                      <option value="MAINTENANCE">Maintenance</option>
                      <option value="OUT_OF_ORDER">Out of Order</option>
                   </select>
                </div>
                <div className="flex flex-col gap-3 justify-center pt-2">
                   <label className="flex items-center gap-3 cursor-pointer group">
                      <input type="checkbox" name="isPublished" checked={formData.isPublished} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                      <div>
                        <span className="block text-sm font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">Published</span>
                        <span className="block text-xs text-gray-500">Visible on the booking page</span>
                      </div>
                   </label>
                   <label className="flex items-center gap-3 cursor-pointer group">
                      <input type="checkbox" name="featured" checked={formData.featured} onChange={handleChange} className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                      <div>
                        <span className="block text-sm font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">Featured Room</span>
                        <span className="block text-xs text-gray-500">Highlight on the homepage</span>
                      </div>
                   </label>
                </div>
              </div>
            </div>
          </form>
        </div>
        
        <div className="p-5 bg-gray-50 border-t border-gray-100 flex justify-end gap-3 shrink-0">
          <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-lg transition-colors">
            Cancel
          </button>
          <button 
            form="room-form" 
            type="submit" 
            disabled={saving}
            className="px-6 py-2.5 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? "Saving..." : <><Check size={16} /> {room ? "Save Changes" : "Create Room"}</>}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
