import { Space_Grotesk } from 'next/font/google';
import Link from 'next/link';

const spaceGrotesk = Space_Grotesk({ 
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

const Blog = () => {
  const blogPosts = [
    {
      id: 1,
      title: "The Future of Web Development in 2024",
      description: "Explore the latest trends and technologies shaping the future of web development, from AI integration to advanced frameworks.",
      image: "/blog-1.jpg",
      date: "March 15, 2024",
      category: "Technology"
    },
    {
      id: 2,
      title: "Building Scalable Applications with Modern Architecture",
      description: "Learn best practices for designing and implementing scalable applications that can grow with your business needs.",
      image: "/blog-2.jpg",
      date: "March 10, 2024",
      category: "Development"
    },
    {
      id: 3,
      title: "UI/UX Design Principles for Better User Experience",
      description: "Discover essential design principles that can transform your user interface and create memorable user experiences.",
      image: "/blog-3.jpg",
      date: "March 5, 2024",
      category: "Design"
    }
  ];

  return (
    <section id="blog" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className={`${spaceGrotesk.className} text-4xl md:text-5xl font-bold text-gray-800 mb-4`}>
            Our Blog
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Stay updated with the latest insights, trends, and best practices in web development and design.
          </p>
        </div>

        {/* Blog Posts Grid */}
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
                
                <p className="text-gray-600 mb-4 line-clamp-3">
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

        {/* View All Posts Button */}
        <div className="text-center mt-12">
          <Link href="/blog">
            <button className="bg-green-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors duration-200 inline-flex items-center">
              View All Posts
              <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Blog; 