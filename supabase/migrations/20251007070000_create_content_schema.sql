-- Create content management tables
CREATE TABLE IF NOT EXISTS public.content_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.content_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  content_text TEXT,
  content_url VARCHAR(500),
  type VARCHAR(50) NOT NULL CHECK (type IN ('document', 'video', 'article', 'report', 'image', 'link')),
  category_id UUID REFERENCES public.content_categories(id),
  required_level INTEGER NOT NULL DEFAULT 1,
  featured BOOLEAN DEFAULT FALSE,
  status VARCHAR(20) DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  tags TEXT[],
  estimated_read_time INTEGER, -- in minutes
  file_size BIGINT, -- in bytes
  mime_type VARCHAR(100),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.content_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content_id UUID REFERENCES public.content_items(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(content_id, user_id)
);

-- Insert default categories
INSERT INTO public.content_categories (name, description) VALUES
('HR Policies', 'Human Resources policies and procedures'),
('Training', 'Training materials and educational content'),
('Compliance', 'Regulatory compliance and legal documents'),
('Finance', 'Financial reports and procedures'),
('Operations', 'Operational guidelines and procedures'),
('Technology', 'IT policies and technical documentation'),
('Marketing', 'Marketing materials and brand guidelines'),
('General', 'General company information and announcements')
ON CONFLICT (name) DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_content_items_type ON public.content_items(type);
CREATE INDEX IF NOT EXISTS idx_content_items_category ON public.content_items(category_id);
CREATE INDEX IF NOT EXISTS idx_content_items_level ON public.content_items(required_level);
CREATE INDEX IF NOT EXISTS idx_content_items_status ON public.content_items(status);
CREATE INDEX IF NOT EXISTS idx_content_items_featured ON public.content_items(featured);
CREATE INDEX IF NOT EXISTS idx_content_views_content ON public.content_views(content_id);
CREATE INDEX IF NOT EXISTS idx_content_views_user ON public.content_views(user_id);

-- Create updated_at trigger function if not exists
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER set_content_categories_updated_at
  BEFORE UPDATE ON public.content_categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_content_items_updated_at
  BEFORE UPDATE ON public.content_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Row Level Security
ALTER TABLE public.content_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_views ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Categories: Everyone can read, only admins can modify
CREATE POLICY "Categories are viewable by authenticated users" ON public.content_categories
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Categories are manageable by content managers" ON public.content_categories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      JOIN public.roles r ON ur.role_id = r.id
      JOIN public.role_permissions rp ON r.id = rp.role_id
      JOIN public.permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = auth.uid()
      AND p.name IN ('content.manage', 'admin.manage')
    )
  );

-- Content Items: Level-based access
CREATE POLICY "Content items are viewable based on user level" ON public.content_items
  FOR SELECT USING (
    status = 'published' AND (
      -- Super admin can see all
      EXISTS (
        SELECT 1 FROM public.user_roles ur
        JOIN public.roles r ON ur.role_id = r.id
        WHERE ur.user_id = auth.uid() AND r.level >= 999999
      )
      OR
      -- Regular users can see content at or below their max level
      required_level <= (
        SELECT COALESCE(MAX(r.level), 0)
        FROM public.user_roles ur
        JOIN public.roles r ON ur.role_id = r.id
        WHERE ur.user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Content items are manageable by content managers and creators" ON public.content_items
  FOR ALL USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      JOIN public.roles r ON ur.role_id = r.id
      JOIN public.role_permissions rp ON r.id = rp.role_id
      JOIN public.permissions p ON rp.permission_id = p.id
      WHERE ur.user_id = auth.uid()
      AND p.name IN ('content.manage', 'admin.manage')
    )
  );

-- Content Views: Users can only manage their own views
CREATE POLICY "Content views are manageable by the viewer" ON public.content_views
  FOR ALL USING (user_id = auth.uid());

-- Add content permissions to existing permissions table
INSERT INTO public.permissions (name, description, category) VALUES
('content.create', 'Create new content items', 'content'),
('content.read', 'View content items', 'content'),
('content.update', 'Update content items', 'content'),
('content.delete', 'Delete content items', 'content'),
('content.manage', 'Full content management access', 'content')
ON CONFLICT (name) DO NOTHING;

-- Grant content permissions to admin roles (if they exist)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.name IN ('Super Admin', 'Administrator', 'Content Manager')
AND p.name LIKE 'content.%'
ON CONFLICT (role_id, permission_id) DO NOTHING;