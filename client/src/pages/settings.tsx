import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Layout from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Edit, Trash2, Users, Bell, Settings as SettingsIcon, Link as LinkIcon } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Team, TeamMembership, AlertRule } from "@shared/schema";

const teamFormSchema = z.object({
  name: z.string().min(1, "Team name is required"),
  description: z.string().optional(),
  alertType: z.enum(["teams", "victorops", "servicedesk", "webhook"]),
  webhookUrl: z.string().url("Valid webhook URL required").optional().or(z.literal("")),
  apiKey: z.string().optional(),
  channelId: z.string().optional(),
  emailList: z.string().optional(),
});

const membershipFormSchema = z.object({
  userEmail: z.string().email("Valid email address required"),
  role: z.enum(["admin", "member"]),
});

export default function Settings() {
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [isTeamDialogOpen, setIsTeamDialogOpen] = useState(false);
  const [isMemberDialogOpen, setIsMemberDialogOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: teams = [], isLoading: teamsLoading } = useQuery({
    queryKey: ['/api/teams'],
  });

  const { data: memberships = [] } = useQuery({
    queryKey: ['/api/teams', selectedTeam?.id, 'members'],
    enabled: !!selectedTeam,
  });

  const { data: alertRules = [] } = useQuery({
    queryKey: ['/api/alert-rules'],
  });

  const teamForm = useForm<z.infer<typeof teamFormSchema>>({
    resolver: zodResolver(teamFormSchema),
    defaultValues: {
      name: "",
      description: "",
      alertType: "teams",
      webhookUrl: "",
      apiKey: "",
      channelId: "",
      emailList: "",
    },
    mode: "onChange",
  });

  const membershipForm = useForm<z.infer<typeof membershipFormSchema>>({
    resolver: zodResolver(membershipFormSchema),
    defaultValues: {
      userEmail: "",
      role: "member",
    },
  });

  const createTeamMutation = useMutation({
    mutationFn: (data: z.infer<typeof teamFormSchema>) =>
      apiRequest('/api/teams', { method: 'POST', body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/teams'] });
      setIsTeamDialogOpen(false);
      teamForm.reset();
      toast({ title: "Team created successfully" });
    },
  });

  const updateTeamMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<z.infer<typeof teamFormSchema>> }) =>
      apiRequest(`/api/teams/${id}`, { method: 'PATCH', body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/teams'] });
      setEditingTeam(null);
      setIsTeamDialogOpen(false);
      teamForm.reset();
      toast({ title: "Team updated successfully" });
    },
  });

  const deleteTeamMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/teams/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/teams'] });
      setSelectedTeam(null);
      toast({ title: "Team deleted successfully" });
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: (data: z.infer<typeof membershipFormSchema>) =>
      apiRequest(`/api/teams/${selectedTeam?.id}/members`, { method: 'POST', body: data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/teams', selectedTeam?.id, 'members'] });
      setIsMemberDialogOpen(false);
      membershipForm.reset();
      toast({ title: "Member added successfully" });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (membershipId: number) =>
      apiRequest(`/api/team-memberships/${membershipId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/teams', selectedTeam?.id, 'members'] });
      toast({ title: "Member removed successfully" });
    },
  });

  const onSubmitTeam = (data: z.infer<typeof teamFormSchema>) => {
    if (editingTeam) {
      updateTeamMutation.mutate({ id: editingTeam.id, data });
    } else {
      createTeamMutation.mutate(data);
    }
  };

  const onSubmitMembership = (data: z.infer<typeof membershipFormSchema>) => {
    addMemberMutation.mutate(data);
  };

  const handleEditTeam = (team: Team) => {
    setEditingTeam(team);
    teamForm.reset({
      name: team.name,
      description: team.description || "",
      alertType: team.alertType as any,
      webhookUrl: team.webhookUrl || "",
      apiKey: team.apiKey || "",
      channelId: team.channelId || "",
      emailList: team.emailList || "",
    });
    setIsTeamDialogOpen(true);
  };

  const getAlertTypeConfig = (alertType: string) => {
    switch (alertType) {
      case 'teams':
        return { label: 'Microsoft Teams', color: 'bg-blue-500' };
      case 'victorops':
        return { label: 'VictorOps', color: 'bg-orange-500' };
      case 'servicedesk':
        return { label: 'Service Desk Plus', color: 'bg-green-500' };
      case 'webhook':
        return { label: 'Generic Webhook', color: 'bg-purple-500' };
      default:
        return { label: 'Unknown', color: 'bg-gray-500' };
    }
  };

  const getIntegrationInstructions = (alertType: string) => {
    switch (alertType) {
      case 'teams':
        return "Enter your Microsoft Teams webhook URL. Go to your Teams channel → Connectors → Incoming Webhook.";
      case 'victorops':
        return "Enter your VictorOps API key and routing key. Find these in your VictorOps Settings → API Keys.";
      case 'servicedesk':
        return "Enter your Service Desk Plus API endpoint and API key for automatic ticket creation.";
      case 'webhook':
        return "Enter any webhook URL to receive JSON alert payloads when incidents occur.";
      default:
        return "";
    }
  };

  if (teamsLoading) {
    return (
      <Layout>
        <div className="p-6">
          <div className="h-8 bg-slate-700 rounded mb-6 w-64"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="bg-slate-900 border-slate-700">
                <CardContent className="p-6">
                  <div className="h-6 bg-slate-700 rounded mb-4"></div>
                  <div className="h-4 bg-slate-700 rounded mb-2"></div>
                  <div className="h-4 bg-slate-700 rounded"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Settings</h1>
        </div>

        <Tabs defaultValue="teams" className="space-y-6">
          <TabsList className="bg-slate-800 border-slate-600">
            <TabsTrigger value="teams" className="flex items-center">
              <Users className="w-4 h-4 mr-2" />
              Teams & Alerts
            </TabsTrigger>
            <TabsTrigger value="general" className="flex items-center">
              <SettingsIcon className="w-4 h-4 mr-2" />
              General Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="teams" className="space-y-6">
            {/* Teams Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 bg-slate-900 border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-white">Teams</CardTitle>
                  <Dialog open={isTeamDialogOpen} onOpenChange={setIsTeamDialogOpen}>
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        onClick={() => {
                          setEditingTeam(null);
                          teamForm.reset();
                        }}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Team
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-slate-900 border-slate-700 text-white">
                      <DialogHeader>
                        <DialogTitle>
                          {editingTeam ? 'Edit Team' : 'Create New Team'}
                        </DialogTitle>
                      </DialogHeader>
                      <Form {...teamForm}>
                        <form onSubmit={teamForm.handleSubmit(onSubmitTeam)} className="space-y-4">
                          <FormField
                            control={teamForm.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Team Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g., Operations Team" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={teamForm.control}
                            name="description"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description</FormLabel>
                                <FormControl>
                                  <Textarea placeholder="Team responsibilities..." {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={teamForm.control}
                            name="alertType"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Alert Integration</FormLabel>
                                <FormControl>
                                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select integration type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="teams">Microsoft Teams</SelectItem>
                                      <SelectItem value="victorops">VictorOps</SelectItem>
                                      <SelectItem value="servicedesk">Service Desk Plus</SelectItem>
                                      <SelectItem value="webhook">Generic Webhook</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {teamForm.watch("alertType") && (
                            <div className="p-3 bg-slate-800 rounded-md">
                              <p className="text-sm text-slate-300">
                                {getIntegrationInstructions(teamForm.watch("alertType"))}
                              </p>
                            </div>
                          )}

                          {(teamForm.watch("alertType") === "teams" || teamForm.watch("alertType") === "servicedesk" || teamForm.watch("alertType") === "webhook") && (
                            <FormField
                              control={teamForm.control}
                              name="webhookUrl"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Webhook URL</FormLabel>
                                  <FormControl>
                                    <Input placeholder="https://..." {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          {teamForm.watch("alertType") === "victorops" && (
                            <>
                              <FormField
                                control={teamForm.control}
                                name="apiKey"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>API Key</FormLabel>
                                    <FormControl>
                                      <Input type="password" placeholder="VictorOps API Key" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={teamForm.control}
                                name="channelId"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Routing Key</FormLabel>
                                    <FormControl>
                                      <Input placeholder="routing-key" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </>
                          )}

                          {teamForm.watch("alertType") === "email" && (
                            <FormField
                              control={teamForm.control}
                              name="emailList"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Email Addresses</FormLabel>
                                  <FormControl>
                                    <Textarea placeholder="email1@company.com, email2@company.com" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          <div className="flex justify-end space-x-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setIsTeamDialogOpen(false)}
                            >
                              Cancel
                            </Button>
                            <Button type="submit" disabled={createTeamMutation.isPending || updateTeamMutation.isPending}>
                              {editingTeam ? 'Update' : 'Create'} Team
                            </Button>
                          </div>
                        </form>
                      </Form>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {teams.map((team: Team) => {
                      const alertConfig = getAlertTypeConfig(team.alertType);
                      return (
                        <div
                          key={team.id}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            selectedTeam?.id === team.id
                              ? 'border-thg-blue bg-thg-blue/10'
                              : 'border-slate-600 hover:border-slate-500'
                          }`}
                          onClick={() => setSelectedTeam(team)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-2">
                                <h3 className="font-semibold text-white">{team.name}</h3>
                                <Badge className={`${alertConfig.color} text-white`}>
                                  {alertConfig.label}
                                </Badge>
                                {team.isActive && (
                                  <Badge variant="outline" className="text-green-400 border-green-400">
                                    Active
                                  </Badge>
                                )}
                              </div>
                              {team.description && (
                                <p className="text-slate-400 text-sm mb-2">{team.description}</p>
                              )}
                              <div className="flex items-center space-x-4 text-xs text-slate-500">
                                <span>Created: {new Date(team.createdAt).toLocaleDateString()}</span>
                                {team.webhookUrl && (
                                  <span className="flex items-center">
                                    <LinkIcon className="w-3 h-3 mr-1" />
                                    Webhook configured
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditTeam(team);
                                }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteTeamMutation.mutate(team.id);
                                }}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {teams.length === 0 && (
                      <div className="text-center py-8">
                        <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-white mb-2">No Teams Yet</h3>
                        <p className="text-slate-400 mb-4">
                          Create your first team to start receiving alerts and notifications.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Team Details Panel */}
              <Card className="bg-slate-900 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white">
                    {selectedTeam ? selectedTeam.name : 'Select a Team'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedTeam ? (
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold text-white mb-2 flex items-center">
                          <Users className="w-4 h-4 mr-2" />
                          Members ({memberships.length})
                        </h4>
                        <div className="space-y-2">
                          {memberships.map((membership: TeamMembership) => (
                            <div key={membership.id} className="flex items-center justify-between p-2 bg-slate-800 rounded">
                              <div>
                                <span className="text-white text-sm">{membership.userEmail}</span>
                                <Badge variant="outline" className="ml-2">
                                  {membership.role}
                                </Badge>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => removeMemberMutation.mutate(membership.id)}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                        
                        <Dialog open={isMemberDialogOpen} onOpenChange={setIsMemberDialogOpen}>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="outline" className="w-full mt-2">
                              <Plus className="w-4 h-4 mr-2" />
                              Add Member
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="bg-slate-900 border-slate-700 text-white">
                            <DialogHeader>
                              <DialogTitle>Add Team Member</DialogTitle>
                            </DialogHeader>
                            <Form {...membershipForm}>
                              <form onSubmit={membershipForm.handleSubmit(onSubmitMembership)} className="space-y-4">
                                <FormField
                                  control={membershipForm.control}
                                  name="userEmail"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Email Address</FormLabel>
                                      <FormControl>
                                        <Input placeholder="user@company.com" {...field} />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                
                                <FormField
                                  control={membershipForm.control}
                                  name="role"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Role</FormLabel>
                                      <FormControl>
                                        <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                                          <SelectTrigger>
                                            <SelectValue placeholder="Select role" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="member">Member</SelectItem>
                                            <SelectItem value="admin">Admin</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />

                                <div className="flex justify-end space-x-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsMemberDialogOpen(false)}
                                  >
                                    Cancel
                                  </Button>
                                  <Button type="submit" disabled={addMemberMutation.isPending}>
                                    Add Member
                                  </Button>
                                </div>
                              </form>
                            </Form>
                          </DialogContent>
                        </Dialog>
                      </div>

                      <div>
                        <h4 className="font-semibold text-white mb-2 flex items-center">
                          <Bell className="w-4 h-4 mr-2" />
                          Alert Configuration
                        </h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Integration:</span>
                            <span className="text-white">{getAlertTypeConfig(selectedTeam.alertType).label}</span>
                          </div>
                          {selectedTeam.webhookUrl && (
                            <div className="flex justify-between">
                              <span className="text-slate-400">Webhook:</span>
                              <span className="text-green-400">Configured</span>
                            </div>
                          )}
                          {selectedTeam.channelId && (
                            <div className="flex justify-between">
                              <span className="text-slate-400">Channel:</span>
                              <span className="text-white">{selectedTeam.channelId}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <p className="text-slate-400">
                        Select a team to view details and manage members.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="general">
            <Card className="bg-slate-900 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">General Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <Label className="text-white">Refresh Interval</Label>
                    <p className="text-sm text-slate-400 mb-2">How often to check for new incidents and updates</p>
                    <Select defaultValue="30">
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="15">15 seconds</SelectItem>
                        <SelectItem value="30">30 seconds</SelectItem>
                        <SelectItem value="60">1 minute</SelectItem>
                        <SelectItem value="300">5 minutes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-white">Timezone</Label>
                    <p className="text-sm text-slate-400 mb-2">Display times in your local timezone</p>
                    <Select defaultValue="UTC">
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="UTC">UTC</SelectItem>
                        <SelectItem value="GMT">GMT</SelectItem>
                        <SelectItem value="EST">EST</SelectItem>
                        <SelectItem value="PST">PST</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}