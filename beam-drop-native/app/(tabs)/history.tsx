import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, Filter, File, Calendar, Download, Share2, Trash2, Eye } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface Transfer {
  id: string;
  name: string;
  size: number;
  type: 'sent' | 'received';
  date: string;
  status: 'active' | 'expired' | 'downloaded';
  downloads: number;
  maxDownloads?: number;
}

export default function HistoryScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'sent' | 'received'>('all');

  const transfers: Transfer[] = [
    {
      id: '1',
      name: 'Project_Documents.zip',
      size: 15728640,
      type: 'sent',
      date: '2024-01-15',
      status: 'active',
      downloads: 3,
      maxDownloads: 10,
    },
    {
      id: '2',
      name: 'presentation.pdf',
      size: 2097152,
      type: 'received',
      date: '2024-01-14',
      status: 'downloaded',
      downloads: 1,
    },
    {
      id: '3',
      name: 'vacation_photos.zip',
      size: 104857600,
      type: 'sent',
      date: '2024-01-13',
      status: 'expired',
      downloads: 5,
      maxDownloads: 5,
    },
    {
      id: '4',
      name: 'contract_final.docx',
      size: 524288,
      type: 'received',
      date: '2024-01-12',
      status: 'active',
      downloads: 0,
    },
  ];

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#10B981';
      case 'expired': return '#EF4444';
      case 'downloaded': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Active';
      case 'expired': return 'Expired';
      case 'downloaded': return 'Downloaded';
      default: return status;
    }
  };

  const filteredTransfers = transfers.filter(transfer => {
    const matchesSearch = transfer.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterType === 'all' || transfer.type === filterType;
    return matchesSearch && matchesFilter;
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Transfer History</Text>
      </View>

      {/* Search and Filter */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Search color="#6B7280" size={20} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search transfers..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.filterButtons}>
          {['all', 'sent', 'received'].map((filter) => (
            <TouchableOpacity
              key={filter}
              onPress={() => setFilterType(filter as any)}
              style={[
                styles.filterButton,
                filterType === filter && styles.filterButtonActive
              ]}
            >
              <Text style={[
                styles.filterButtonText,
                filterType === filter && styles.filterButtonTextActive
              ]}>
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Transfer List */}
      <ScrollView style={styles.transferList} showsVerticalScrollIndicator={false}>
        {filteredTransfers.map((transfer, index) => (
          <Animated.View 
            key={transfer.id}
            entering={FadeInUp.delay(index * 100)}
            style={styles.transferItem}
          >
            <View style={styles.transferHeader}>
              <View style={styles.transferInfo}>
                <View style={styles.fileIcon}>
                  <File color="#8B5CF6" size={20} />
                </View>
                <View style={styles.transferDetails}>
                  <Text style={styles.transferName} numberOfLines={1}>
                    {transfer.name}
                  </Text>
                  <View style={styles.transferMeta}>
                    <Text style={styles.transferSize}>
                      {formatFileSize(transfer.size)}
                    </Text>
                    <Text style={styles.transferDot}>•</Text>
                    <Text style={styles.transferDate}>
                      {formatDate(transfer.date)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.transferStatus}>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(transfer.status) + '20' }
                ]}>
                  <Text style={[
                    styles.statusText,
                    { color: getStatusColor(transfer.status) }
                  ]}>
                    {getStatusText(transfer.status)}
                  </Text>
                </View>
                <Text style={styles.transferType}>
                  {transfer.type === 'sent' ? 'Sent' : 'Received'}
                </Text>
              </View>
            </View>

            {/* Transfer Stats */}
            {transfer.type === 'sent' && (
              <View style={styles.transferStats}>
                <View style={styles.statItem}>
                  <Download color="#6B7280" size={16} />
                  <Text style={styles.statText}>
                    {transfer.downloads}
                    {transfer.maxDownloads && ` / ${transfer.maxDownloads}`} downloads
                  </Text>
                </View>
              </View>
            )}

            {/* Actions */}
            <View style={styles.transferActions}>
              <TouchableOpacity style={styles.actionButton}>
                <Eye color="#6B7280" size={16} />
                <Text style={styles.actionButtonText}>View</Text>
              </TouchableOpacity>
              
              {transfer.status === 'active' && (
                <TouchableOpacity style={styles.actionButton}>
                  <Share2 color="#6B7280" size={16} />
                  <Text style={styles.actionButtonText}>Share</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity style={[styles.actionButton, styles.actionButtonDanger]}>
                <Trash2 color="#EF4444" size={16} />
                <Text style={[styles.actionButtonText, styles.actionButtonTextDanger]}>
                  Delete
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        ))}

        {filteredTransfers.length === 0 && (
          <Animated.View entering={FadeInUp} style={styles.emptyState}>
            <File color="#D1D5DB" size={48} />
            <Text style={styles.emptyStateTitle}>No transfers found</Text>
            <Text style={styles.emptyStateDescription}>
              {searchQuery ? 'Try adjusting your search terms' : 'Start sharing files to see your history here'}
            </Text>
          </Animated.View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 28,
    color: '#1F2937',
  },
  searchSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#1F2937',
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  filterButtonActive: {
    backgroundColor: '#8B5CF6',
  },
  filterButtonText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#6B7280',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  transferList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  transferItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  transferHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  transferInfo: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 12,
  },
  fileIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transferDetails: {
    flex: 1,
  },
  transferName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 4,
  },
  transferMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transferSize: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  transferDot: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
    marginHorizontal: 8,
  },
  transferDate: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  transferStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 4,
  },
  statusText: {
    fontFamily: 'Inter-Medium',
    fontSize: 12,
  },
  transferType: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: '#9CA3AF',
  },
  transferStats: {
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  transferActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  actionButtonDanger: {
    backgroundColor: '#FEF2F2',
  },
  actionButtonText: {
    fontFamily: 'Inter-Medium',
    fontSize: 14,
    color: '#6B7280',
  },
  actionButtonTextDanger: {
    color: '#EF4444',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateDescription: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});