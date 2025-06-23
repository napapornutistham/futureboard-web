import { Space_Grotesk } from 'next/font/google';
import Link from 'next/link';

const spaceGrotesk = Space_Grotesk({ 
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

const BlogPage = () => {
  const blogPosts = [
    {
      id: 1,
      title: "The Future of Web Development in 2024",
      description: "Explore the latest trends and technologies shaping the future of web development, from AI integration to advanced frameworks. This comprehensive guide covers everything from emerging technologies to best practices that will define the industry in the coming year.",
      image: "/blog-1.jpg",
      date: "March 15, 2024",
      category: "Technology",
      readTime: "5 min read"
    },
    {
      id: 2,
      title: "Building Scalable Applications with Modern Architecture",
      description: "Learn best practices for designing and implementing scalable applications that can grow with your business needs. Discover architectural patterns, database design strategies, and deployment methodologies that ensure your applications can handle increasing loads.",
      image: "/blog-2.jpg",
      date: "March 10, 2024",
      category: "Development",
      readTime: "8 min read"
    },
    {
      id: 3,
      title: "UI/UX Design Principles for Better User Experience",
      description: "Discover essential design principles that can transform your user interface and create memorable user experiences. From color theory to interaction design, learn how to create interfaces that users love to interact with.",
      image: "/blog-3.jpg",
      date: "March 5, 2024",
      category: "Design",
      readTime: "6 min read"
    },
    {
      id: 4,
      title: "The Rise of AI in Web Development",
      description: "Artificial Intelligence is revolutionizing how we build and maintain websites. From automated testing to intelligent content generation, AI tools are becoming essential for modern web developers.",
      image: "/blog-4.jpg",
      date: "February 28, 2024",
      category: "Technology",
      readTime: "7 min read"
    },
    {
      id: 5,
      title: "Performance Optimization Techniques for React Applications",
      description: "Learn advanced techniques to optimize your React applications for better performance. From code splitting to memoization, discover strategies that will make your apps faster and more efficient.",
      image: "/blog-5.jpg",
      date: "February 20, 2024",
      category: "Development",
      readTime: "10 min read"
    },
    {
      id: 6,
      title: "Creating Accessible Web Applications",
      description: "Web accessibility is not just a legal requirement but a moral imperative. Learn how to create web applications that are usable by people with disabilities, ensuring your products reach the widest possible audience.",
      image: "/blog-6.jpg",
      date: "February 15, 2024",
      category: "Design",
      readTime: "9 min read"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className={`${spaceGrotesk.className} text-3xl md:text-4xl font-bold text-gray-800`}>
                Our Blog
              </h1>
              <p className="text-gray-600 mt-2">
                Insights, trends, and best practices in web development and design
              </p>
            </div>
            <Link 
              href="/"
              className="inline-flex items-center text-green-600 hover:text-green-700 font-medium transition-colors duration-200"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Home
            </Link>
          </div>
        </div>
      </div>

      {/* Blog Posts */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogPosts.map((post) => (
            <article key={post.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
              {/* Blog Image */}
              <div className="h-48 bg-gradient-to-br from-green-400 to-blue-500 relative overflow-hidden">
                <div className="absolute inset-0 bg-black bg-opacity-20"></div>
                <div className="absolute top-4 left-4">
                  <span className="bg-white text-gray-800 px-3 py-1 rounded-full text-sm font-medium">
                    {post.category}
                  </span>
                </div>
                <div className="absolute top-4 right-4">
                  <span className="bg-black bg-opacity-50 text-white px-2 py-1 rounded text-xs">
                    {post.readTime}
                  </span>
                </div>
              </div>

              {/* Blog Content */}
              <div className="p-6">
                <div className="flex items-center text-sm text-gray-500 mb-3">
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                  </svg>
                  {post.date}
                </div>
                
                <h3 className={`${spaceGrotesk.className} text-xl font-bold text-gray-800 mb-3 hover:text-green-600 transition-colors duration-200`}>
                  {post.title}
                </h3>
                
                <p className="text-gray-600 mb-4 line-clamp-4">
                  {post.description}
                </p>
                <Link href={`/blog/${post.id}`}>
                <button className="inline-flex items-center text-green-600 font-medium hover:text-green-700 transition-colors duration-200">
                  Read More
                  <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* Load More Button */}
        <div className="text-center mt-12">
          <button className="bg-green-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors duration-200 inline-flex items-center">
            Load More Posts
            <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

export default BlogPage; 