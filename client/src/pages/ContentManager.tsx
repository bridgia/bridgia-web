import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Loader2, Save, LogOut } from "lucide-react";

interface ContentSection {
  id: number;
  section: string;
  title: string | null;
  subtitle: string | null;
  description: string | null;
  content: string | null;
  metadata: string | null;
}

export default function ContentManager() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [sections, setSections] = useState<ContentSection[]>([]);
  const [editData, setEditData] = useState<Partial<ContentSection>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loginMutation = trpc.admin.login.useMutation();
  const contentQuery = trpc.content.getAll.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const updateMutation = trpc.content.update.useMutation();

  useEffect(() => {
    if (contentQuery.data) {
      setSections(contentQuery.data);
    }
  }, [contentQuery.data]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await loginMutation.mutateAsync({ password });
      setIsAuthenticated(true);
      setPassword("");
      setMessage({ type: "success", text: "Logged in successfully!" });
    } catch (error) {
      setMessage({ type: "error", text: "Invalid password" });
    }
  };

  const handleSelectSection = (section: ContentSection) => {
    setSelectedSection(section.section);
    setEditData({
      title: section.title ?? "",
      subtitle: section.subtitle ?? "",
      description: section.description ?? "",
      content: section.content ?? "",
      metadata: section.metadata ?? "",
    });
  };

  const handleSaveChanges = async () => {
    if (!selectedSection) return;

    setIsSaving(true);
    try {
      const cleanData = Object.fromEntries(
        Object.entries(editData).filter(([, v]) => v !== null && v !== undefined)
      );
      await updateMutation.mutateAsync({
        section: selectedSection,
        ...cleanData,
      } as any);
      setMessage({ type: "success", text: "Content updated successfully!" });
      contentQuery.refetch();
    } catch (error) {
      setMessage({ type: "error", text: "Failed to update content" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setSelectedSection(null);
    setEditData({});
    setSections([]);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#774f9f] to-[#6a4a8a] flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Admin Dashboard</CardTitle>
            <CardDescription>Enter your password to manage website content</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  disabled={loginMutation.isPending}
                />
              </div>
              {message && (
                <div className={`p-3 rounded text-sm ${message.type === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                  {message.text}
                </div>
              )}
              <Button
                type="submit"
                className="w-full bg-[#774f9f] hover:bg-[#6a4a8a]"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Logging in...
                  </>
                ) : (
                  "Login"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-[#774f9f]">Content Manager</h1>
            <p className="text-gray-600 mt-2">Edit your website content easily</p>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="flex items-center gap-2"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>

        {message && (
          <div className={`p-4 rounded-lg mb-6 ${message.type === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sections List */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Sections</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {contentQuery.isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-[#774f9f]" />
                  </div>
                ) : sections.length === 0 ? (
                  <p className="text-gray-500 text-sm">No sections found</p>
                ) : (
                  sections.map((section) => (
                    <button
                      key={section.id}
                      onClick={() => handleSelectSection(section)}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedSection === section.section
                          ? "bg-[#774f9f] text-white"
                          : "bg-gray-100 hover:bg-gray-200 text-gray-900"
                      }`}
                    >
                      <div className="font-medium capitalize">{section.section.replace("-", " ")}</div>
                      {section.title && <div className="text-xs opacity-75 truncate">{section.title}</div>}
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Editor */}
          <div className="lg:col-span-2">
            {selectedSection ? (
              <Card>
                <CardHeader>
                  <CardTitle>Edit {selectedSection.replace("-", " ")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Title</label>
                    <Input
                      value={editData.title || ""}
                      onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                      placeholder="Section title"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Subtitle</label>
                    <Input
                      value={editData.subtitle || ""}
                      onChange={(e) => setEditData({ ...editData, subtitle: e.target.value })}
                      placeholder="Section subtitle"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Description</label>
                    <Textarea
                      value={editData.description || ""}
                      onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                      placeholder="Section description"
                      rows={3}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Content</label>
                    <Textarea
                      value={editData.content || ""}
                      onChange={(e) => setEditData({ ...editData, content: e.target.value })}
                      placeholder="Main content"
                      rows={5}
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={handleSaveChanges}
                      className="flex-1 bg-[#774f9f] hover:bg-[#6a4a8a]"
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-gray-500">Select a section to edit</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
