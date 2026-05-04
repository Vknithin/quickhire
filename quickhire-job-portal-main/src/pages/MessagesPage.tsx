import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';

interface Conversation {
  user_id: number;
  display_name: string;
  email: string;
  avatar_url: string;
  role: string;
  latest_message: string;
  created_at: string;
  is_read: boolean;
  sender_id: number;
}

interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  is_read: boolean;
  created_at: string;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedUser, setSelectedUser] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(() => {
      fetchConversations(false);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Handle new chat initiated from other pages via URL params
    const newUserId = searchParams.get('userId');
    const newUserName = searchParams.get('name');
    
    if (newUserId && !loading && conversations.length >= 0) {
      const existingConv = conversations.find(c => c.user_id === Number(newUserId));
      if (existingConv) {
         setSelectedUser(existingConv);
         searchParams.delete('userId');
         searchParams.delete('name');
         setSearchParams(searchParams, { replace: true });
      } else if (newUserName) {
         const tempConv: Conversation = {
           user_id: Number(newUserId),
           display_name: newUserName,
           email: '',
           avatar_url: '',
           role: 'user',
           latest_message: 'Start a new conversation',
           created_at: new Date().toISOString(),
           is_read: true,
           sender_id: user?.id ? Number(user.id) : 0
         };
         setConversations(prev => [tempConv, ...prev]);
         setSelectedUser(tempConv);
         searchParams.delete('userId');
         searchParams.delete('name');
         setSearchParams(searchParams, { replace: true });
      }
    }
  }, [searchParams, loading, conversations]);

  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser.user_id, false);
      const interval = setInterval(() => {
        fetchMessages(selectedUser.user_id, false);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [selectedUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchConversations = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const res = await api.get('/messages/conversations');
      setConversations(res.data);
    } catch (err) {
      console.error('Failed to fetch conversations', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const fetchMessages = async (userId: number, showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const res = await api.get(`/messages/${userId}`);
      setMessages(res.data);
    } catch (err) {
      console.error('Failed to fetch messages', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedUser(conv);
    fetchMessages(conv.user_id);
    setConversations(conversations.map(c => 
      c.user_id === conv.user_id ? { ...c, is_read: true } : c
    ));
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    try {
      const res = await api.post('/messages', {
        receiverId: selectedUser.user_id,
        content: newMessage
      });
      setMessages([...messages, res.data]);
      setNewMessage('');
      fetchConversations(false);
    } catch (err) {
      toast.error('Failed to send message');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loading && conversations.length === 0) {
    return (
      <div className="h-screen w-full flex items-center justify-center pt-16">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl pt-24 h-[calc(100vh)] flex gap-6">
      <div className="w-1/3 min-w-[300px] bg-background border rounded-lg flex flex-col overflow-hidden shadow-sm">
        <div className="p-4 border-b bg-muted/20">
          <h2 className="font-semibold text-xl flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" />
            Messages
          </h2>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No messages yet.
            </div>
          ) : (
            <div className="flex flex-col">
              {conversations.map(conv => (
                <button
                  key={conv.user_id}
                  onClick={() => handleSelectConversation(conv)}
                  className={`w-full text-left p-4 flex gap-3 items-center border-b transition-colors hover:bg-muted/50 ${selectedUser?.user_id === conv.user_id ? 'bg-primary/5 border-l-4 border-l-primary' : 'border-l-4 border-l-transparent'}`}
                >
                  <Avatar>
                    <AvatarImage src={conv.avatar_url} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {conv.display_name?.charAt(0) || conv.email?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-center mb-1">
                      <h3 className="font-medium truncate text-sm">{conv.display_name || conv.email}</h3>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(conv.created_at).toLocaleDateString([], { month: 'short', day: 'numeric'})}
                      </span>
                    </div>
                    <p className={`text-xs truncate ${!conv.is_read && conv.sender_id !== user?.id ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>
                      {conv.sender_id === user?.id ? 'You: ' : ''}{conv.latest_message}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 bg-background border rounded-lg flex flex-col overflow-hidden shadow-sm">
        {selectedUser ? (
          <>
            <div className="p-4 border-b flex items-center gap-3 bg-muted/10">
              <Avatar>
                <AvatarImage src={selectedUser.avatar_url} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {selectedUser.display_name?.charAt(0) || selectedUser.email?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-medium">{selectedUser.display_name || selectedUser.email}</h3>
                <p className="text-xs text-muted-foreground capitalize">{selectedUser.role}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, index) => {
                const isMine = msg.sender_id === user?.id;
                // Add a date divider if it's a new day
                const prevMsg = index > 0 ? messages[index - 1] : null;
                const showDate = !prevMsg || new Date(msg.created_at).getDate() !== new Date(prevMsg.created_at).getDate();
                
                return (
                  <React.Fragment key={msg.id}>
                    {showDate && (
                      <div className="flex justify-center my-4">
                        <span className="text-[10px] bg-muted px-2 py-1 rounded-full text-muted-foreground">
                          {new Date(msg.created_at).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    )}
                    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] rounded-2xl px-4 py-2 shadow-sm ${isMine ? 'bg-primary text-primary-foreground rounded-tr-sm' : 'bg-muted text-foreground rounded-tl-sm'}`}>
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        <p className={`text-[10px] mt-1 text-right ${isMine ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t bg-background">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  className="flex-1 rounded-full px-4"
                />
                <Button type="submit" size="icon" className="rounded-full h-10 w-10 shrink-0" disabled={!newMessage.trim()}>
                  <Send className="w-4 h-4 ml-0.5" />
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground bg-muted/5">
            <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center mb-4">
              <MessageSquare className="w-8 h-8 opacity-40" />
            </div>
            <h3 className="text-lg font-medium text-foreground">Your Messages</h3>
            <p className="text-sm">Select a conversation from the sidebar to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}
