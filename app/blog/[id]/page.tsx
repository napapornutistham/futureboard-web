import { Space_Grotesk } from 'next/font/google';
import Link from 'next/link';
import { notFound } from 'next/navigation';

const spaceGrotesk = Space_Grotesk({ 
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

// Blog data - in a real app, this would come from a database or CMS
const blogPosts = [
  {
    id: 1,
    title: "The Future of Web Development in 2024",
    description: "Explore the latest trends and technologies shaping the future of web development, from AI integration to advanced frameworks.",
    content: `
      <p>The landscape of web development is constantly evolving, and 2024 brings exciting new trends and technologies that are reshaping how we build for the web.</p>
      
      <h2>AI Integration in Web Development</h2>
      <p>Artificial Intelligence is becoming increasingly integrated into web development workflows. From AI-powered code generation to intelligent testing and optimization, developers are leveraging AI to streamline their processes and create more sophisticated applications.</p>
      
      <h2>Advanced Frameworks and Tools</h2>
      <p>Modern frameworks like Next.js, React, and Vue.js continue to evolve with new features that improve performance, developer experience, and user experience. The rise of serverless architectures and edge computing is also changing how we deploy and scale applications.</p>
      
      <h2>Performance and Accessibility</h2>
      <p>Performance optimization and accessibility remain top priorities. Core Web Vitals, mobile-first design, and inclusive development practices are essential for creating successful web applications that serve all users effectively.</p>
      
      <p>As we move forward in 2024, staying updated with these trends and technologies will be crucial for web developers who want to create cutting-edge applications that meet modern user expectations.</p>
    `,
    image: "/blog-1.jpg",
    date: "March 15, 2024",
    category: "Technology",
    author: "John Doe",
    readTime: "5 min read"
  },
  {
    id: 2,
    title: "Building Scalable Applications with Modern Architecture",
    description: "Learn best practices for designing and implementing scalable applications that can grow with your business needs.",
    content: `
      <p>Scalability is a critical consideration when building modern web applications. As your user base grows, your application needs to handle increased load without compromising performance or user experience.</p>
      
      <h2>Microservices Architecture</h2>
      <p>Microservices architecture allows you to break down your application into smaller, independent services that can be developed, deployed, and scaled independently. This approach provides flexibility and resilience but requires careful planning and implementation.</p>
      
      <h2>Database Design and Optimization</h2>
      <p>Proper database design is fundamental to scalability. This includes choosing the right database type (SQL vs NoSQL), implementing efficient indexing strategies, and considering read/write patterns that match your application's needs.</p>
      
      <h2>Load Balancing and Caching</h2>
      <p>Implementing load balancing distributes traffic across multiple servers, while caching strategies (Redis, CDN, etc.) reduce database load and improve response times. These techniques are essential for handling high-traffic scenarios.</p>
      
      <p>By implementing these architectural patterns and best practices, you can build applications that scale gracefully as your business grows.</p>
    `,
    image: "/blog-2.jpg",
    date: "March 10, 2024",
    category: "Development",
    author: "Jane Smith",
    readTime: "7 min read"
  },
  {
    id: 3,
    title: "UI/UX Design Principles for Better User Experience",
    description: "Discover essential design principles that can transform your user interface and create memorable user experiences.",
    content: `
      <p>Great user experience is the result of thoughtful design decisions that prioritize user needs and behaviors. Understanding fundamental UI/UX principles can help you create interfaces that are both beautiful and functional.</p>
      
      <h2>User-Centered Design</h2>
      <p>User-centered design puts the needs and goals of your users at the forefront of every design decision. This involves conducting user research, creating personas, and testing your designs with real users to ensure they meet actual needs.</p>
      
      <h2>Visual Hierarchy and Typography</h2>
      <p>Effective visual hierarchy guides users through your interface in a logical way. Typography choices, color usage, and spacing all contribute to creating clear information architecture that helps users find what they're looking for quickly.</p>
      
      <h2>Consistency and Accessibility</h2>
      <p>Consistent design patterns and interactions help users learn your interface faster. Additionally, accessibility considerations ensure that your designs work for users with disabilities, creating inclusive experiences for everyone.</p>
      
      <p>By applying these principles consistently, you can create user experiences that are intuitive, engaging, and memorable.</p>
    `,
    image: "/blog-3.jpg",
    date: "March 5, 2024",
    category: "Design",
    author: "Mike Johnson",
    readTime: "6 min read"
  }
];

interface BlogPostPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { id } = await params;
  const post = blogPosts.find(p => p.id === parseInt(id));
  
  if (!post) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <Link href="/blog" className="inline-flex items-center text-green-600 hover:text-green-700 transition-colors duration-200 mb-4">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Blog
          </Link>
        </div>
      </div>

      {/* Blog Post Content */}
      <div className="container mx-auto px-4 py-12">
        <article className="max-w-4xl mx-auto">
          {/* Header */}
          <header className="mb-8">
            <div className="flex items-center text-sm text-gray-500 mb-4">
              <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium mr-4">
                {post.category}
              </span>
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
              </svg>
              {post.date}
              <span className="mx-2">•</span>
              <span>{post.readTime}</span>
            </div>
            
            <h1 className={`${spaceGrotesk.className} text-4xl md:text-5xl font-bold text-gray-800 mb-4`}>
              {post.title}
            </h1>
            
            <p className="text-xl text-gray-600 mb-6">
              {post.description}
            </p>
            
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-blue-500 rounded-full mr-3"></div>
              <div>
                <p className="font-medium text-gray-800">{post.author}</p>
                <p className="text-sm text-gray-500">Author</p>
              </div>
            </div>
          </header>

          {/* Featured Image */}
          <div className="h-64 md:h-96 bg-gradient-to-br from-green-400 to-blue-500 rounded-lg mb-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-black bg-opacity-20"></div>
          </div>

          {/* Content */}
          <div className="prose prose-lg max-w-none">
            <div 
              className="text-gray-700 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />
          </div>

          {/* Footer */}
          <footer className="mt-12 pt-8 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-500">Share this post:</span>
                <button className="text-gray-400 hover:text-blue-600 transition-colors duration-200">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/>
                  </svg>
                </button>
                <button className="text-gray-400 hover:text-blue-600 transition-colors duration-200">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M22.46 6c-.77.35-1.6.58-2.46.69.88-.53 1.56-1.37 1.88-2.38-.83.5-1.75.85-2.72 1.05C18.37 4.5 17.26 4 16 4c-2.35 0-4.27 1.92-4.27 4.29 0 .34.04.67.11.98C8.28 9.09 5.11 7.38 3 4.79c-.37.63-.58 1.37-.58 2.15 0 1.49.75 2.81 1.91 3.56-.71 0-1.37-.2-1.95-.5v.03c0 2.08 1.48 3.82 3.44 4.21a4.22 4.22 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.98 8.521 8.521 0 0 1-5.33 1.84c-.34 0-.68-.02-1.02-.06C3.44 20.29 5.7 21 8.12 21 16 21 20.33 14.46 20.33 8.79c0-.19 0-.37-.01-.56.84-.6 1.56-1.36 2.14-2.23z"/>
                  </svg>
                </button>
                <button className="text-gray-400 hover:text-blue-600 transition-colors duration-200">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                </button>
              </div>
              
              <Link href="/blog">
                <button className="bg-green-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors duration-200">
                  Back to Blog
                </button>
              </Link>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
} 